// Isekai Sandbox — conteúdo extra, parte 4: duas missões por reino, uma por companheiro, livros e contratos. Carrega depois de historia/dialogos.js.
'use strict';
(() => {
const H = Historia, D = H.roteiro, { fala, mata, junta, usa, povo, reino, amigo, em, achado, CACA, COLETA, NOME_BICHO } = H.kitMissao;
const bando = (b, n, o) => ({ bicho: [].concat(b), n, max: n, r: 10, raio: 50, ...o });

// ============================== Solária ==============================
reino('s4_sino', 'solaria', 'anselmo', 5, 'Meio sino de atraso', 'O sino parece cansado.',
  'O sino da Igreja do Véu toca meio segundo depois do que devia. Ninguém nota. O Irmão Anselmo não dorme há um mês.', [
  junta('lingote_cobre', 4, 'Consiga 4 lingotes de cobre para emendar o badalo'), fala('ferraz', 's4_ferraz', 'Leve o cobre a Mestre Ferraz', { leva: [['lingote_cobre', 4]] }),
  fala('anselmo', 's4_fim', 'Leve o badalo novo ao Irmão Anselmo'),
], { moedas: 90, itens: [['amuleto_concha', 1]] });
D('s4_sino', `
  anselmo/triste: Você ouviu? Agora há pouco. O sino.
  jogador: Ouvi. Ele tocou.
  anselmo/triste: Tocou DEPOIS. Meio segundo. A corda desce, eu conto "um", e ele só responde no "e meio".
  > Ninguém mais percebeu.
    anselmo/neutro: É o que me tira o sono. Se só eu percebo, ou o sino está doente, ou eu estou.
  > Talvez ele esteja pensando.
    anselmo/surpreso: Um sino que pensa antes de falar. Isso o faria melhor do que metade do meu coro.
  anselmo/neutro: O badalo gastou de um lado. Com quatro lingotes de cobre, o Ferraz emenda. Eu iria, mas alguém precisa ficar aqui, contando.
  > Eu trago o cobre.
    anselmo/feliz: Que o Véu lhe devolva em horas de sono.
    * aceita:s4_sino
  > Agora não dá.
    anselmo/neutro: Eu espero. Mais meio segundo não me mata. Eu acho.
`);
D('s4_ferraz', `
  jogador: Mestre, é para o badalo do sino!
  ferraz/surpreso: Cavalo no HINO?
  jogador: BADALO! DO SINO!
  ferraz/feliz: Ah! Esse eu escuto! É a única coisa que eu ainda escuto direito, sabia? Bate aqui, ó. No peito.
  ferraz/triste: Faz um mês que ele bate torto. Achei que fosse o meu coração.
  ferraz/determinado: Pronto. Diz ao irmão que agora vai na hora. E que eu também dormi mal.
`);
D('s4_fim', `
  narrador: O Irmão Anselmo troca o badalo com as mãos tremendo. Puxa a corda. Conta "um".
  narrador: O sino responde no "um".
  anselmo/feliz: ...
  jogador: O Ferraz também tinha percebido. Ele sente no peito.
  anselmo/surpreso: O Ferraz? O surdo? Então éramos dois, cada um achando que estava doente sozinho.
  anselmo/riso: Vou convidá-lo para tocar aos domingos. Ele vai adorar. A cidade, talvez não.
`);
reino('s5_letra', 'solaria', 'brites', 6, 'A letra miúda da Guilda', 'Que pilha de papel é essa?',
  'Uma caixa de contratos sumiu da Guilda. O estranho é que os contratos continuam sendo cumpridos.', [
  povo('aldeao', 2, 's5_povo', 'Pergunte a 2 moradores quem fez o serviço', { reino: 'solaria', tema: 'Quem cumpriu o seu contrato?', alvo: em('alvorada', -86, 1, 87, 20) }),
  mata('goblin', 5, 'Recupere a caixa com os goblins do portão', em('alvorada', 14, 1, 122), bando(['goblin', 'goblin_arqueiro'], 5)), fala('brites', 's5_fim', 'Leve a caixa a Brites'),
], { moedas: 130, itens: [['lanca_bambu', 1]] });
D('s5_letra', `
  brites/bravo: Reclamação. Reclamação. Elogio. Elogio?! Ninguém elogia a Guilda. Eu trabalho aqui há vinte anos.
  brites/neutro: Roubaram uma caixa de contratos na terça. Na quarta, os clientes começaram a agradecer.
  > Isso não é bom?
    brites/bravo: É PÉSSIMO! Alguém está fazendo o nosso serviço de graça! E melhor!
  > Quer que eu investigue?
    brites/riso: Quero. Discretamente. Se for um voluntário, traga aqui para eu contratar. Ou prender. Decido na hora.
  > Eu descubro quem é.
    brites/neutro: Comece pelos moradores para lá da muralha. Eles são os satisfeitos.
    * aceita:s5_letra
  > Deixa quem está quieto.
    brites/neutro: Hm. Tentador.
`);
D('s5_povo', `
  jogador: Quem cumpriu o seu contrato da Guilda?
  @/feliz: Aquele baixinho! Verde, de panela na cabeça. Entregou a encomenda inteira, só faltava uma mordida.
  @/neutro: Falava pouco. Deixou um recibo desenhado. Sou eu, sorrindo. Ficou parecido.
`);
D('s5_fim', `
  jogador: Eram goblins. Eles acharam que a caixa era uma lista de brincadeiras.
  brites/surpreso: Brincadeiras.
  jogador: "Achar a vaca." "Levar o queijo." "Espantar o urso." Eles ainda tinham feito uma tabela de pontos.
  brites/riso: Vinte anos tentando motivar aventureiro, e bastava uma tabela de pontos.
  brites/determinado: Fique com esta lança. Estava no fundo da caixa, com um bilhete: "prêmio de quem ganhar". Pelas contas deles, foi você.
`);

// ============================== Hanamori ==============================
reino('h4_panda', 'hana', 'okiku', 9, 'O cliente que não paga', 'Aquele panda é da casa?',
  'Um panda se sentou na varanda da casa de chá há seis dias. Ele não pediu nada. Ele também não saiu.', [
  junta('bambu', 10, 'Corte 10 bambus', em('hanamori', -20, 1, 112, 70)), fala('tenko', 'h4_tenko', 'Pergunte a Tenko, que deu nome ao panda'), fala('okiku', 'h4_fim', 'Leve o bambu a Dona Okiku', { leva: [['bambu', 10]] }),
], { moedas: 110, itens: [['amuleto_panda', 1], ['mochi_flor', 3]] });
D('h4_panda', `
  okiku/neutro: Seis dias. Ele se sentou, suspirou e ficou. Já servi chá verde, chá preto e chá frio. Ele cheira e olha para o lado.
  > A senhora tentou mandar embora?
    okiku/riso: Meu bem, você já tentou mandar embora duzentos quilos de boa vontade?
  > Talvez ele goste daqui.
    okiku/feliz: Todos gostam. A diferença é que os outros usam a cadeira. Ele usa a varanda inteira.
  okiku/neutro: Os fregueses adoram. Tiram o sapato e encostam nele. Mas ele não come, e isso me aflige. Hóspede com fome é vergonha de três gerações.
  > Vou cortar bambu.
    okiku/feliz: Dez varas, das finas. E pergunte à Tenko. Foi ela quem deu nome a ele. Quem dá nome sabe das coisas.
    * aceita:h4_panda
  > Depois eu vejo isso.
    okiku/neutro: Ele também disse isso. Do jeito dele.
`);
D('h4_tenko', `
  tenko/feliz: O nome dele é Senhor Terça-Feira! Porque ele chegou na terça e tem cara de terça!
  jogador: Por que ele não come?
  tenko/neutro: Porque está esperando os outros. Panda educado não começa sozinho. Todo mundo sabe.
  jogador: Que outros?
  tenko/surpreso: Ué. Quem mora na casa! A Dona Okiku nunca se senta. Ela serve, serve, serve. Ele está esperando ELA.
`);
D('h4_fim', `
  jogador: O Senhor Terça-Feira está esperando a senhora se sentar.
  okiku/surpreso: Eu? Eu não me sento em horário de serviço. Desde... desde que abri a casa.
  narrador: Dona Okiku olha para o panda. O panda olha para a almofada vazia.
  narrador: Ela se senta. O panda pega um bambu, devagar, e oferece outro a ela.
  okiku/riso: ...Que coisa horrível. É muito fibroso.
  okiku/feliz: Fique para o chá. Hoje quem serve é você. Eu estou acompanhada.
`);
reino('h5_silabas', 'hana', 'jubei', 12, 'Dezessete sílabas', 'O senhor parece preocupado.',
  'O daimyo Ren pediu a Jubei uma opinião sincera sobre o novo haicai. O mestre enfrentou onze duelos. Este ele não quer.', [
  povo('aldeao', 3, 'h5_povo', 'Peça a opinião de 3 moradores de Hanamori', { reino: 'hana', tema: 'O que você achou do haicai do daimyo?', alvo: em('hanamori', 0, 1, 40, 20) }),
  fala('daimyo_ren', 'h5_ren', 'Leve as opiniões ao daimyo Ren'), fala('jubei', 'h5_fim', 'Conte a Jubei como foi'),
], { moedas: 140, itens: [['capa_outono', 1]] });
D('h5_silabas', `
  jubei/triste: O daimyo me mostrou um haicai. "Lua no telhado / o gato também me olha / sopa esfriando".
  jogador: E o que o senhor achou?
  jubei/neutro: Ele pediu sinceridade. Eu fingi um desmaio.
  > Está tão ruim assim?
    jubei/neutro: Não sei. Esse é o problema. Eu gostei da sopa.
  > O senhor tem medo dele?
    jubei/bravo: De espada, não. De poeta, sim. Espada a gente vê chegando.
  jubei/determinado: Vá perguntar ao povo. Se todo mundo tiver a mesma opinião, não é covardia minha. É pesquisa.
  > Eu pergunto.
    jubei/feliz: E não diga que fui eu. Diga que foi o bambu.
    * aceita:h5_silabas
  > Diga a verdade a ele, mestre.
    jubei/neutro: Hm. Volte quando tiver uma sugestão menos perigosa.
`);
D('h5_povo', `
  jogador: O que você achou do haicai da sopa?
  @/surpreso: Vai ficar entre nós? ...Eu achei bonito. Fiquei pensando na sopa o dia inteiro.
  @/neutro: Mas não diga nada, não. Os outros vão rir de mim. Todo mundo diz que é ruim.
`);
D('h5_ren', `
  daimyo_ren/neutro: Trouxe opiniões. Seja breve. Já preparei uma expressão de indiferença.
  jogador: Todo mundo gostou. E todo mundo acha que é o único.
  daimyo_ren/surpreso: ...Todos?
  jogador: Principalmente da sopa.
  daimyo_ren/triste: A sopa era verdade. Eu fiquei olhando a lua, lembrei de alguém, e ela esfriou. Tentei tirar esse verso três vezes. Parecia pequeno demais.
  > Foi o verso de que mais gostaram.
    daimyo_ren/feliz: Então o próximo será inteiro sobre sopa.
  > Continue escrevendo pequeno.
    daimyo_ren/feliz: Pequeno. Hm. Isso dá um bom título.
`);
D('h5_fim', `
  jogador: Ele vai escrever outro. Sobre sopa.
  jubei/surpreso: E eu?
  jogador: O bambu mandou lembranças. Ele entendeu na hora.
  jubei/riso: HÁ! Trinta anos ensinando a esconder a intenção, e fui lido por um homem que não acha nem o próprio chinelo.
  jubei/feliz: Leve esta capa. É de folhas do Bosque Rubro. Eu a ganhei num duelo de silêncio. Durou nove dias.
`);

// ============================== Sylvaren ==============================
reino('y4_velho', 'sylva', 'irial', 14, 'O velho do bosque', 'Que tremor foi esse?',
  'Uma colina ao sul de Folhalta se levantou, espreguiçou-se e está de mau humor. Alguém pregou uma placa nela.', [
  mata('yeti_musgo', 1, 'Acalme o velho do bosque, ao sul de Folhalta', em('folhalta', 30, 1, 110), bando('yeti_musgo', 1, { r: 8 })), fala('irial', 'y4_fim', 'Volte a Irial'),
], { moedas: 170, itens: [['adagas_espinho', 1], ['pocao_seiva', 2]] });
D('y4_velho', `
  irial/neutro: Tremor? Não. Aquilo foi um bocejo.
  irial: Havia uma colina ao sul. Redonda, simpática. Os namorados iam ver as estrelas de cima dela. Ontem ela se levantou.
  > Colinas se levantam aqui?
    irial/neutro: Só as que estavam dormindo. É raro. A última foi no tempo da minha avó, e ela ainda reclamava do barulho.
  > O que a acordou?
    irial/triste: Pregaram uma placa. "Vista bonita". Com quatro pregos.
  irial/determinado: Ele está assustado, e gente grande assustada machuca sem querer. Canse-o. Só isso. Quando ele cair, volta a dormir. E, por favor, tire os pregos.
  > Eu tiro os pregos.
    irial/feliz: Obrigada. Leve calma. E alguma armadura.
    * aceita:y4_velho
  > Isso parece perigoso.
    irial/neutro: É uma colina com dor nas costas. Claro que é perigoso.
`);
D('y4_fim', `
  jogador: Ele se deitou outra vez. Já tem até um passarinho em cima.
  irial/feliz: E os pregos?
  jogador: Quatro. Aqui.
  irial/triste: Tão pequenos. É sempre assim. A gente cuida do tamanho da pessoa e esquece de olhar o tamanho do prego.
  irial/neutro: Vou fincar a placa ao lado, no chão. "Vista bonita. Favor não acordar."
`);
reino('y5_dedos', 'sylva', 'broto', 13, 'Dois dedos antes da festa', 'Por que você está em cima desse banquinho?',
  'Broto faz cento e treze anos em breve e prometeu a todos que estaria mais alto. Faltam dois dedos.', [
  junta('flor_azul', 6, 'Colha 6 flores azuis para a poção de Broto', em('folhalta', 30, 1, 110, 70)), fala('irial', 'y5_irial', 'Peça a Irial uma poção de crescer', { leva: [['flor_azul', 6]] }), fala('broto', 'y5_fim', 'Leve a poção a Broto'),
], { moedas: 130, itens: [['anel_mare', 1], ['salada_lume', 2]] });
D('y5_dedos', `
  broto/determinado: Não é um banquinho. É uma estratégia.
  broto/triste: Minha festa é logo. Eu falei para todo mundo que ia estar deste tamanho. Olha. Falta isto aqui.
  jogador: Dois dedos.
  broto/triste: Dois dedos SEUS! Dos meus são três!
  > Ninguém vai reparar.
    broto/bravo: A Thaliel repara. Ela mede com o olho. Ela é o próprio metro.
  > E se a gente pedir ajuda?
    broto/surpreso: A Irial faz poção de tudo! Deve ter uma de crescer! Só precisa de flor azul. Eu acho. Azul é cor de alto.
  > Vou buscar as flores.
    broto/feliz: Seis! Uma para cada dedo que falta, contando com sobra!
    * aceita:y5_dedos
  > Fique no banquinho.
    broto/determinado: Eu FICO. Eu tenho resistência.
`);
D('y5_irial', `
  jogador: Broto quer uma poção de crescer.
  irial/riso: Existe uma. Leva cento e poucos anos para fazer efeito. Ele está tomando desde que nasceu.
  irial/neutro: Mas flor azul serve para chá. E chá, com a pessoa certa, faz a gente se sentar mais reto.
  irial/feliz: Diga que é fortíssima. E que só funciona se ele descer do banquinho.
`);
D('y5_fim', `
  broto/surpreso: É ESSA? Tem cheiro de... chá.
  jogador: Fortíssima. Só funciona fora do banquinho.
  narrador: Broto desce. Bebe tudo de uma vez. Fecha os olhos. Estica o pescoço, as costas, os dedos do pé.
  broto/feliz: CRESCI! Eu senti! Aqui, na nuca!
  > Dá para notar.
    broto/riso: EU SABIA! Azul é cor de alto!
  > Você já estava bem antes.
    broto/neutro: ...É? Assim, com três dedos faltando? Hm. Vou lembrar disso também. De propósito.
`);

// ============================== Nívea ==============================
reino('n4_bico', 'nivea', 'olli', 16, 'Exército de bico', 'Por que os pinguins estão em fila?',
  'Olli, campeão de bola de neve, recrutou um exército de pinguins para defender Cristália. Os pinguins vieram pelo peixe.', [
  junta('peixe_cru', 5, 'Consiga 5 peixes frescos para o soldo da tropa', em('cristalia', 60, 1, 120, 80)), fala('olli', 'n4_treino', 'Leve o soldo ao general Olli', { leva: [['peixe_cru', 5]] }),
  mata('esqueleto_geada', 4, 'Defenda o portão dos esqueletos da geada', em('cristalia', 60, 1, 120), bando('esqueleto_geada', 4)), fala('olli', 'n4_fim', 'Apresente-se ao general'),
], { moedas: 170, itens: [['capa_viajante', 1], ['chocolate_quente', 3], ['gelo_eterno', 1]] });
D('n4_bico', `
  olli/determinado: SENTIDO! ...Não, você não. Eles.
  narrador: Doze pinguins olham para Olli. Um olha para o próprio pé.
  olli/feliz: É a Primeira Divisão de Bico de Cristália! Todos têm cachecol. O cachecol é a farda.
  > Eles obedecem a você?
    olli/neutro: Obedecem se eu der peixe. A Dagna disse que com gente é igual.
  > Contra quem é a guerra?
    olli/triste: Contra os homens de osso. Eles andam em volta do portão de noite. Ninguém fala, para não assustar as crianças. Mas eu sou criança e já estou assustado.
  olli/determinado: Preciso de cinco peixes. É o soldo.
  > Vou buscar, general.
    olli/surpreso: ...General. Você ouviu? {Ele|Ela} disse GENERAL!
    * aceita:n4_bico
  > Que tal chamar os guardas?
    olli/neutro: Os guardas são bons. Mas não deslizam de barriga.
`);
D('n4_treino', `
  narrador: O soldo é pago em quatro segundos. Um pinguim recebe duas vezes e finge que não.
  olli/determinado: Plano! Vocês cuidam dos de osso, eu e a Divisão cuidamos da retaguarda. Retaguarda é atrás. Bem atrás.
  jogador: Boa posição.
  olli/neutro: Se der errado, a gente escorrega. É a nossa especialidade.
`);
D('n4_fim', `
  olli/feliz: A gente viu TUDO! De trás da estalagem! O Cabo Sardinha até fechou os olhos na parte feia, mas ele é novo!
  jogador: Relatório, general: portão seguro.
  olli/neutro: ...Um deles tinha um cachecol. Por baixo dos ossos. Você viu?
  > Vi. Era velho e muito comprido.
    olli/triste: Então ele era daqui. Alguém fez para ele.
  > Não reparei.
    olli/triste: Eu reparei.
  olli/determinado: Vou fazer uma cova direito. Com a Divisão inteira em fila. Ninguém de cachecol fica do lado de fora.
`);
reino('n5_lei', 'nivea', 'asgerd', 18, 'A lei do chocolate', 'O que está escrito nessa placa?',
  'A lei mais antiga de Nívea diz que ninguém passa o inverno sem chocolate quente. A Irmã Lis está há três invernos fora da lei.', [
  junta('chocolate_quente', 3, 'Consiga 3 chocolates quentes (a estalagem vende; o caldeirão também faz)'), fala('lis', 'n5_lis', 'Leve o chocolate à Irmã Lis, na estufa', { leva: [['chocolate_quente', 3]] }), fala('asgerd', 'n5_fim', 'Preste contas a Asgerd'),
], { moedas: 190, itens: [['martelo_gelo', 1]] });
D('n5_lei', `
  asgerd/neutro: É a Lei Número Um. "Em Nívea, ninguém atravessa o inverno sem chocolate quente." As outras leis vieram depois, e são piores.
  > E quem descumpre?
    asgerd/determinado: Leva um chocolate quente. À força.
  asgerd/triste: A Irmã Lis não aparece aqui há três invernos. Diz que não pode deixar a estufa. Que as flores sentem a falta dela.
  asgerd: Flor nenhuma sente falta por três invernos seguidos. Eu conheço essa desculpa. Eu mesma inventei.
  > Eu levo até ela.
    asgerd/feliz: Três canecas. Uma para ela, uma para você e uma para a desculpa.
    * aceita:n5_lei
  > Talvez ela queira ficar só.
    asgerd/neutro: Talvez. Mas só e com frio são duas coisas, meu bem.
`);
D('n5_lis', `
  lis/surpreso: Isso é... São três canecas.
  jogador: É a lei.
  lis/triste: A Asgerd mandou. Ela sempre manda alguém, no começo do inverno. Eu digo que as flores precisam de mim.
  > Elas precisam?
    lis/neutro: Elas crescem sozinhas. Quem precisa sou eu. Aqui dentro nunca neva, e eu não tenho de lembrar de nada.
  > O chocolate está esfriando.
    lis/feliz: ...Está. Que falta de educação a minha.
  narrador: Vocês bebem em silêncio, entre as flores. A terceira caneca fica na bancada, soltando vapor.
  lis/feliz: Diga à Asgerd que eu levo a caneca de volta. Pessoalmente. Amanhã.
`);
D('n5_fim', `
  jogador: Ela vai trazer a caneca. Amanhã.
  asgerd/surpreso: Ela disse amanhã? Com esta palavra?
  asgerd/feliz: Então hoje eu faxino. E coloco a cadeira dela perto do fogo. E não digo nada. Vou ficar com a boca fechada, assim, ó.
  jogador: A senhora não vai conseguir.
  asgerd/riso: Não vou. Mas vou tentar por uns bons dois minutos!
`);

// ============================== Brasaforja ==============================
reino('f4_linha', 'forja', 'dita', 23, 'Obra na linha', 'Que barulho é esse lá fora?',
  'Dois golems de magma se deitaram nos trilhos ao sul de Engrena. São quentinhos, dizem os golems. São TRILHOS, diz Dita.', [
  mata('golem_magma', 2, 'Tire os golems de magma da linha, ao sul de Engrena', em('engrena', 4, 1, 108), bando('golem_magma', 2, { r: 12 })), fala('dita', 'f4_fim', 'Avise Dita que a linha está livre'),
], { moedas: 260, itens: [['escudo_magma', 1]] });
D('f4_linha', `
  dita/bravo: É a minha paciência acabando.
  dita/neutro: Dois golems de magma. Desceram do vulcão, acharam os trilhos e deitaram. Trilho segura calor. Para eles é um cobertor.
  > E o trem?
    dita/bravo: O trem parou, apitou, e um deles apitou DE VOLTA.
  > Já tentaram conversar?
    dita/neutro: Mandei o Quilate. Ele voltou sem sobrancelha e encantado.
  dita/determinado: Se eles dormirem ali, o ferro entorta, e quem desentorta sou eu. Dá um jeito?
  > Deixa comigo.
    dita/feliz: Leva água. E coragem. A água evapora, a coragem dizem que não.
    * aceita:f4_linha
  > Está quente demais para mim.
    dita/riso: Está quente demais para todo mundo, por isso eu ganho tão bem. É mentira, eu ganho mal.
`);
D('f4_fim', `
  jogador: Linha livre. Um deles deixou uma marca de abraço no trilho.
  dita/surpreso: De abraço.
  jogador: Os dois braços. Bem certinho.
  dita/triste: ...Droga. Agora eu vou ter pena.
  dita/determinado: Tem um pátio velho atrás da fundição, com trilho desativado. Vou acender o carvão embaixo. Se vier outro, tem onde deitar.
  dita/neutro: Isto aqui saiu do que sobrou deles. Virou um escudo bom. Segura pelo lado frio.
`);
reino('f5_marmita', 'forja', 'zeca', 24, 'Marmita do terceiro turno', 'Quem esqueceu essa marmita?',
  'Toda noite aparece uma marmita no guichê do Zeca. O bilhete diz "para quem estiver no turno". Faz três dias que ela não vem.', [
  junta('carne_assada', 3, 'Consiga 3 carnes assadas'), povo('aldeao', 3, 'f5_povo', 'Pergunte a 3 moradores de Engrena sobre a marmita', { reino: 'forja', tema: 'Sabe de uma marmita?', alvo: em('engrena', 0, 1, 40, 20) }),
  fala('dita', 'f5_dita', 'Leve a comida a Dita', { leva: [['carne_assada', 3]] }), fala('zeca', 'f5_fim', 'Volte ao guichê do Zeca'),
], { moedas: 250, itens: [['anel_faisca', 1], ['pao_queijo', 5]] });
D('f5_marmita', `
  zeca/neutro: Ninguém esqueceu. Ela aparece. Toda noite, dezoito anos. "Para quem estiver no turno."
  zeca/feliz: Eu sou sempre quem está no turno. O outro guichê nunca abriu.
  zeca/triste: Mas faz três dias que não vem. Não é pela comida. É que eu nunca soube de quem é. E se a pessoa não estiver bem?
  > Vou perguntar por aí.
    zeca/feliz: Obrigado! Leva alguma coisa quente. Se achar a pessoa, a gente devolve o jantar. Dezoito anos atrasado, mas devolve.
    * aceita:f5_marmita
  > Deve ter sido engano.
    zeca/neutro: Seis mil enganos seguidos, com farofa? Acho que não.
`);
D('f5_povo', `
  jogador: Você sabe de quem é a marmita do guichê do Zeca?
  @/surpreso: Do Zeca? Achei que fosse o Zeca quem deixava na MINHA porta!
  @/neutro: Toda semana tem uma. "Para quem estiver no turno." Tempero igual. Quem é que cozinha para um bairro inteiro sem contar?
`);
D('f5_dita', `
  jogador: Dita. Você sabe de umas marmitas?
  dita/surpreso: Que marmitas. Não sei de marmita nenhuma. Quem falou?
  jogador: Você está com farinha no cotovelo.
  dita/triste: ...Queimei a mão na terça. Não consigo mexer a panela. Só isso. Não é nada.
  > Dezoito anos, Dita.
    dita/bravo: Alguém tinha que lembrar que o terceiro turno também janta! E não conta para ninguém, senão me agradecem.
  > Eu trouxe carne assada. Hoje é a sua vez.
    dita/surpreso: Minha... Faz tempo que ninguém... Está bom de sal. Droga. Está muito bom.
`);
D('f5_fim', `
  zeca/surpreso: Achou? A pessoa está bem?
  jogador: Queimou a mão. Pediu para não dizer quem é.
  zeca/neutro: Entendi. Então não vou perguntar se tem moicano.
  jogador: Não pergunte.
  zeca/riso: E não vou reparar que o bairro inteiro combinou de cozinhar até a mão dela sarar. Um dia cada um. Hoje é o meu. Você acha que ela gosta de pão de queijo?
`);

// ============================== Miragem ==============================
// O camelo da missão aparece no ponto enquanto ela estiver ativa
const camelo = (G, a) => { if (H.dist(a) > 60 || G.ents.list.some(e => e.deMissao === 'g4_camelo' && !e.fora && !e.morto)) return; const y = G.world.top(Math.floor(a.x), Math.floor(a.z)); if (y < 2) return;
  G.ents.cria('camelo', a.x + 1.6, y + 1, a.z, { deMissao: 'g4_camelo', semIA: 1, intocavel: 1, yaw: 1.2 }); };
reino('g4_camelo', 'miragem', 'samira', 25, 'Camelo com opinião', 'Por que a caravana não saiu?',
  'O camelo mais velho de Samira se sentou ao sul de Safira e se recusa a carregar mais uma saca. Ele tem argumentos.', [
  junta('maca', 4, 'Consiga 4 maçãs para abrir a negociação'), usa(em('safira', 10, 1, 122), 'Negociar', 'Camelo emburrado', 'g4_conversa', 'Negocie com o camelo ao sul de Safira', { leva: [['maca', 4]], monta: camelo, raioE: 5 }), fala('samira', 'g4_fim', 'Leve a proposta a Samira'),
], { moedas: 300, itens: [['caril_dunas', 3], ['amuleto_casco', 1]] });
D('g4_camelo', `
  samira/bravo: Porque o Paxá sentou! Trinta anos de estrada, e hoje ele resolveu ter opinião!
  > Paxá?
    samira/neutro: O camelo. Custou mais que a minha casa. É mais bem-educado que os meus irmãos.
  > Talvez a carga esteja pesada.
    samira/surpreso: São só seis sacas! ...Sete, com a de tapetes. Oito, com a minha mala. Não me olhe assim.
  samira/neutro: Ele empacou ao sul do portão. Tentei gritar, tentei chorar. Você é de fora. Ele respeita estrangeiro.
  > Eu falo com ele.
    samira/feliz: Leva maçã. Nunca se chega a uma negociação de mãos vazias. Essa lição é de graça. A próxima, não.
    * aceita:g4_camelo
  > Você sabe que ele é um camelo.
    samira/riso: E você sabe que eu sou uma mercadora. Todos temos defeitos.
`);
D('g4_conversa', `
  narrador: O camelo está sentado como quem espera uma audiência. Olha para você. Olha para as maçãs.
  jogador: A Samira mandou uma proposta. Quatro maçãs, e você se levanta.
  narrador: O camelo come uma maçã. Continua sentado.
  > Cinco sacas em vez de oito?
    narrador: O camelo come a segunda maçã e estica uma perna.
  > Folga às sextas?
    narrador: O camelo come a segunda maçã e, muito devagar, pisca. Na sua terra isso seria um "estou ouvindo".
  jogador: E ela leva a própria mala.
  narrador: O camelo se levanta. Come as duas últimas maçãs já de pé, por princípio.
`);
D('g4_fim', `
  jogador: Ele aceitou. Cinco sacas. E você carrega a sua mala.
  samira/bravo: EU carrego?! Quem ele pensa que é?
  samira/neutro: ...
  samira/triste: Ele carregou a minha mãe, sabia? No dia em que ela veio para Safira. Eu tinha quatro anos e ia na frente, segurando a corda. Achava que eu é que estava guiando.
  samira/feliz: Está bem. Cinco sacas. Mas não diga a ele que foi fácil. Negociante tem que sofrer um pouco.
`);
reino('g5_vidro', 'miragem', 'idris', 27, 'Rastro de vidro', 'O que é esse pedaço de vidro?',
  'Escorpiões rubros desceram das Terras de Brasa. Por onde passam, a areia vira vidro. O velho Idris acha que eles estão escrevendo.', [
  mata('escorpiao_rubro', 3, 'Vença os escorpiões rubros ao sul de Safira', em('safira', 10, 1, 122), bando('escorpiao_rubro', 3, { r: 12 })), fala('sultana_zahira', 'g5_zahira', 'Mostre o desenho de vidro à sultana'), fala('idris', 'g5_fim', 'Volte ao velho Idris'),
], { moedas: 340, itens: [['cajado_noite', 1]] });
D('g5_vidro', `
  idris/neutro: Vidro de areia. Uma linha só, contínua, de três dedos de largura. Os guardas chamam de "sujeira".
  idris/surpreso: Mas olhe a curva. Veja como ela volta. Isto não é um rastro. É caligrafia.
  > Quem escreveu?
    idris/neutro: Escorpiões rubros. O ferrão deles derrete a areia. Desceram do norte, e a cidade está com medo, com razão.
  > O que está escrito?
    idris/triste: Não sei. Passei a vida lendo línguas mortas. Esta é a primeira que ainda pode me picar.
  idris/determinado: Afaste-os da cidade antes que alguém se machuque. E, se puder, copie o desenho antes que o vento cubra.
  > Eu vou.
    idris/feliz: Não pise nas letras!
    * aceita:g5_vidro
  > Vidro é só vidro.
    idris/neutro: E tinta é só tinta. Volte quando mudar de ideia.
`);
D('g5_zahira', `
  jogador: Majestade, os escorpiões deixaram isto na areia.
  sultana_zahira/surpreso: Isto... Onde você copiou isto?
  jogador: Ao sul do portão. Em vidro.
  sultana_zahira/triste: É o desenho do tapete do meu quarto. Tem trezentos anos. Ninguém sabe de onde veio o padrão.
  sultana_zahira/neutro: Então foi daqui. Alguém viu um bicho atravessar a areia e achou tão bonito que teceu.
  sultana_zahira/feliz: Diga ao Idris que não é uma carta. É uma assinatura. E que a cerca do sul vai mudar de lugar. Eles passam por ali há mais tempo do que nós.
`);
D('g5_fim', `
  idris/surpreso: Um tapete! O padrão da casa real! Eu cruzei aquele tapete mil vezes e nunca olhei para baixo!
  > O senhor estava lendo.
    idris/riso: Estava. Estou sempre lendo. É um jeito muito culto de não ver nada.
  > Agora sabemos o que diz.
    idris/feliz: Diz "eu passei por aqui". Meu {jovem amigo|jovem amiga}, todo livro que já li diz exatamente isso.
  idris/neutro: Fique com este cajado. Estava entre duas estantes, fazendo sombra. Ele combina com quem anda de noite.
`);

// ============================== Zéfira ==============================
reino('z4_olhos', 'zefira', 'iara', 20, 'Quem pisca primeiro', 'As baleias estão desafinadas?',
  'Olhos da tempestade se juntaram num círculo de pedras. As baleias, que não têm medo de nada, estão dando a volta.', [
  mata('olho_tempestade', 3, 'Vença os olhos da tempestade no círculo de runas', () => achado('circulo_runico', 'zefira'), bando('olho_tempestade', 3, { r: 9, raio: 45 })), fala('iara', 'z4_fim', 'Volte a Iara'),
], { moedas: 230, itens: [['arco_aurora', 1]] });
D('z4_olhos', `
  iara/neutro: Não estão desafinadas. Estão cantando baixinho. Baleia só canta baixo quando não quer acordar alguém.
  > Quem dorme lá em cima?
    iara/triste: Ninguém dorme. Estão olhando. São olhos da tempestade. Aparecem quando um temporal não termina direito.
  > Como um temporal não termina?
    iara/neutro: Do mesmo jeito que uma conversa. Alguém vai embora no meio.
  iara: Eles se juntaram num círculo de pedras, lá embaixo. Encaram o céu. As baleias não gostam de ser encaradas.
  > Eu desço e resolvo.
    iara/feliz: Se eles olharem para você, não pisque primeiro. É a única regra que eles conhecem.
    * aceita:z4_olhos
  > Hoje eu fico nas nuvens.
    iara/neutro: Então ouça. Até baixinho é bonito.
`);
D('z4_fim', `
  narrador: Antes que você diga qualquer coisa, Iara levanta a mão. Longe, uma nota comprida enche o céu.
  iara/feliz: Voltaram ao tom.
  jogador: Quando o último caiu, choveu. Só ali, em cima das pedras. Um minuto.
  iara/surpreso: Então era isso. Faltava um minuto de chuva.
  iara/feliz: Vou anotar na partitura. "Aqui, chover." Tome este arco. A corda veio do norte, mas a paciência é daqui.
`);
reino('z5_reserva', 'zefira', 'jonas', 21, 'Luz de reserva', 'E se o farol apagar?',
  'Jonas nunca faltou a uma noite de farol. Este ano o joelho dele começou a prever o tempo, e a escada tem trezentos degraus.', [
  junta('cogumelo_lume', 5, 'Consiga 5 cogumelos-lume'), fala('iara', 'z5_iara', 'Peça a Iara que ensine os cogumelos a obedecer'), fala('jonas', 'z5_fim', 'Leve a luz de reserva a Jonas', { leva: [['cogumelo_lume', 5]] }),
], { moedas: 220, itens: [['tonico_estrada', 3], ['anel_capivara', 1]] });
D('z5_reserva', `
  jonas/bravo: O farol não apaga.
  jonas/neutro: ...Mas a escada tem trezentos degraus. Ontem eu contei quatrocentos. O joelho conta diferente.
  > Alguém podia ajudar.
    jonas/bravo: Não preciso de ajuda. Preciso de menos degraus.
  > E uma luz que acenda sozinha?
    jonas/surpreso: Sozinha? Como as lá de Sylvaren? Aqueles cogumelos sem-vergonha que brilham quando escurece?
  jonas/neutro: Não para substituir. De reserva. Para uma noite de joelho ruim. Uma só.
  > Vou buscar os cogumelos.
    jonas/feliz: Cinco. E não conte a ninguém. Principalmente ao joelho.
    * aceita:z5_reserva
  > O senhor ainda aguenta.
    jonas/neutro: Aguento. É o que eu digo no degrau duzentos.
`);
D('z5_iara', `
  jogador: Dá para fazer um cogumelo-lume acender na hora certa?
  iara/riso: Dá. Eles brilham quando ouvem uma nota grave. É por isso que Sylvaren fica acesa: as árvores roncam.
  iara/neutro: É para o Jonas? Ele não vai admitir.
  jogador: Não é para o Jonas.
  iara/feliz: Claro que não. Coloque-os na janela do leste. A primeira baleia da noite passa ali às oito. Ela mesma acende.
`);
D('z5_fim', `
  jogador: Na janela do leste. A baleia das oito acende.
  narrador: Vocês esperam no primeiro degrau. Às oito, uma nota atravessa a parede. Lá em cima, cinco luzes verdes abrem os olhos.
  jonas/surpreso: ...
  jonas/triste: Quarenta anos eu acendi esse farol para quem estivesse lá fora. Nunca me passou pela cabeça que quem estivesse lá fora pudesse acendê-lo para mim.
  > Hoje o senhor descansa.
    jonas/feliz: Hoje. Só hoje. Senta aí. Dá para ver bem daqui de baixo. Eu nunca tinha visto daqui de baixo.
`);

// ============================== companheiros ==============================
amigo('c_lyra4', 'lyra', 14, 'Aula para um escudo só', 'O Gil está de armadura?', 'Gil pediu a Lyra que o ensinasse a ser cavaleiro. Lyra disse sim antes de lembrar que ninguém nunca a ensinou.', [
  fala('gil', 'c_lyra4_gil', 'Veja como Gil está indo'), mata('goblin', 5, 'Mostre a Gil uma luta de verdade, no portão', em('alvorada', 14, 1, 122), bando(['goblin', 'goblin_arqueiro'], 5)), fala('lyra', 'c_lyra4_fim', 'Fale com Lyra'),
], { faz: 'laco:lyra*18', moedas: 180, itens: [['escudo_casco', 1]] }, { req: ['c_lyra2', 'c_lyra3'] });
D('c_lyra4', `
  lyra/surpreso: É uma panela. Duas panelas. Uma na frente, outra atrás.
  lyra/triste: Ele me pediu aula. Eu falei "claro!" com a mão na cintura e tudo. Aí cheguei em casa e percebi que eu não sei ensinar.
  > Ensine o que ensinaram a você.
    lyra/triste: Ninguém me ensinou. Eu ficava atrás da cerca vendo o Caled treinar e copiava com um cabo de vassoura. Aprendi tudo ao contrário. Era espelhado!
  > Você sabe cair. Comece por aí.
    lyra/surpreso: Eu sei MUITO cair.
  lyra/determinado: Vai falar com ele por mim? Vê se ele já desistiu. Se não desistiu, me avisa, que aí eu fico nervosa.
  > Eu vou.
    lyra/feliz: Diz que a aula de hoje é no portão. E que é para ele olhar o SEU pé, não a espada.
    * aceita:c_lyra4
  > Você consegue sozinha.
    lyra/triste: Consigo. Só preciso de uns minutos. Uns mil.
`);
D('c_lyra4_gil', `
  gil/determinado: Eu não desisti! Eu caí onze vezes hoje! A Lyra disse que cair é a primeira aula!
  jogador: E o que mais ela ensinou?
  gil/neutro: Que escudo não é para se esconder atrás. É para alguém se esconder atrás de VOCÊ.
  gil/surpreso: Aí ela ficou quieta um tempão e foi assoar o nariz. Ela está gripada?
  > Um pouquinho.
    gil/determinado: Então eu protejo ela hoje. Vamos para o portão!
`);
D('c_lyra4_fim', `
  lyra/feliz: Ele ficou olhando o seu pé o tempo todo! Decorou! Depois fez igualzinho, caiu e levantou rindo!
  jogador: Você é uma boa professora.
  lyra/surpreso: Eu? Eu inventei metade!
  lyra/neutro: ...Sabe, atrás daquela cerca, o Caled treinava sempre virado para o mesmo lado. Eu achava que era por causa do sol.
  lyra/triste: Hoje eu me virei para o Gil enxergar melhor. E entendi. O sol estava na cara dele, todo dia. Ele se virava para EU enxergar.
  > Ele sabia que você estava lá.
    lyra/riso: Aquele idiota! A vida inteira me dando aula escondido!
  lyra/feliz: Toma. Este escudo é novo e não range. Mas eu ensinei uma musiquinha para ele. Se bater de lado, ele faz "tum".
`);
amigo('c_kaede3', 'kaede', 17, 'Alvo fácil', 'Você nunca erra?', 'Tenko desafiou Kaede para um concurso de pontaria. Kaede nunca perdeu. Isso, segundo Tenko, é o problema dela.', [
  fala('tenko', 'c_kaede3_tenko', 'Combine as regras com Tenko'), junta('pluma_rosa', 3, 'Consiga 3 plumas rosadas (flamingos do pântano e da costa deixam cair)'), fala('kaede', 'c_kaede3_fim', 'Leve as plumas a Kaede', { leva: [['pluma_rosa', 3]] }),
], { faz: 'laco:kaede*18', moedas: 220, itens: [['katana_trovao', 1]] }, { req: ['c_kaede2'] });
D('c_kaede3', `
  kaede/neutro: Não.
  jogador: Nem uma vez?
  kaede/neutro: Uma. Não gostei. Parei.
  > Parou de errar?
    kaede/surpreso: ...Parei de atirar no que era difícil. É quase a mesma coisa.
  > Isso é meio triste.
    kaede/bravo: É eficiente.
  kaede/triste: A menina da máscara disse isso na frente de todo mundo. "Você só atira em alvo fácil." Tem oito anos. Doeu mais que o Oni.
  kaede/neutro: Ela me desafiou. Eu aceitei. Preciso que alguém vá saber as regras. Eu... prefiro não perguntar.
  > Eu vou.
    kaede/feliz: Leve dango. Ela negocia melhor de boca cheia. Igual a mim.
    * aceita:c_kaede3
  > Vá você. É só uma criança.
    kaede/neutro: Exatamente. Não tem como intimidar.
`);
D('c_kaede3_tenko', `
  tenko/feliz: Regra um: o alvo é uma pluma de flamingo. Regra dois: ela tem que estar caindo.
  jogador: Pluma caindo não vai em linha reta.
  tenko/neutro: Eu sei. Regra três: quem acertar perde.
  jogador: Quem ACERTAR perde?
  tenko/riso: É! Ganha quem errar mais bonito! Ela nunca treinou isso. Eu treino todo dia!
`);
D('c_kaede3_fim', `
  kaede/surpreso: Quem errar mais bonito.
  jogador: Foram as regras.
  narrador: Kaede solta a primeira pluma. Atira. A flecha passa longe e assusta um pato. O pato olha para ela.
  narrador: Segunda pluma. A flecha entorta num galho, bate num sino e cai dentro de uma sopa.
  kaede/surpreso: ...
  kaede/riso: Você viu o SINO?
  narrador: É a primeira vez que você a ouve rir com o corpo inteiro.
  kaede/feliz: Perdi. Quer dizer, ganhei. A menina vai ser insuportável. Fique com esta katana. Eu estava guardando para alguém que não errasse. Que bobagem.
`);
amigo('c_tobias3', 'tobias', 26, 'Aniversário do Parafuso', 'Por que você está escondendo um chapéu de festa?', 'Tobias não sabe em que dia montou o Parafuso. Decidiu que é hoje. Falta o bolo, e falta contar ao Parafuso o que é um aniversário.', [
  junta('bolo_festa', 1, 'Consiga um bolo de festa (faz-se no forno)'), fala('mestra_octavia', 'c_tobias3_octavia', 'Convide a mestra Octávia'), fala('tobias', 'c_tobias3_fim', 'Leve o bolo a Tobias', { leva: [['bolo_festa', 1]] }),
], { faz: 'laco:tobias*18', moedas: 280, itens: [['pistola_concha', 1], ['nucleo_vapor', 2]] }, { req: ['c_tobias2'] });
D('c_tobias3', `
  tobias/surpreso: Que chapéu?! Não tem chapéu! Fala baixo!
  tobias/feliz: É surpresa. Hoje é aniversário do Parafuso. Eu acho. Eu não anotei o dia em que ele ligou.
  > E como sabe que é hoje?
    tobias/neutro: Porque hoje ele me trouxe a chave certa antes de eu pedir. Achei que merecia uma data.
  > Ele sabe o que é aniversário?
    tobias/triste: Eu expliquei. Ele perguntou se dói.
  tobias/determinado: Preciso de um bolo. Ele não come, mas gosta de olhar as velas. E alguém tem que convidar a mestra Octávia. Eu tentei. Gaguejei e pedi demissão sem querer.
  > Bolo e convite. Entendido.
    tobias/riso: Você é a minha pessoa favorita de carne!
    * aceita:c_tobias3
  > Agora estou sem tempo.
    tobias/neutro: Tudo bem. Eu mudo o aniversário para amanhã. É a vantagem de não ter anotado.
`);
D('c_tobias3_octavia', `
  jogador: Mestra, o Tobias quer convidar a senhora para o aniversário do Parafuso.
  mestra_octavia/neutro: O autômato pequeno. Aquele que rouba biscoito da minha mesa e deixa uma porca como pagamento.
  mestra_octavia: Tenho quarenta e duas porcas numa gaveta. Não me pergunte por que guardei.
  > A senhora vem?
    mestra_octavia/bravo: Estou em turno integral. A União não para por causa de um... Que horas?
  jogador: Às seis.
  mestra_octavia/feliz: Vou passar por acaso. Às seis em ponto. Por acaso.
`);
D('c_tobias3_fim', `
  narrador: O bolo tem três velas. Parafuso olha para elas. Depois para Tobias. Depois para as velas.
  parafuso/surpreso: Bip?
  tobias/riso: Ele quer saber o que acontece quando apaga.
  > Você faz um pedido.
    narrador: Parafuso pensa. Dá para ouvir. Então sopra vapor, com todo o cuidado, e apaga as três.
  tobias/surpreso: O que você pediu? Ah, não pode contar, senão... Ele já contou. Ele pediu "igual".
  jogador: Igual a quê?
  tobias/triste: Igual a hoje. Ele pediu que amanhã fosse igual a hoje.
  narrador: Na porta, a mestra Octávia, por acaso, segura um embrulho. São quarenta e duas porcas polidas, num cordão.
  tobias/feliz: ...Eu vou anotar a data. Desta vez eu vou anotar.
`);
amigo('c_nyx3', 'nyx', 30, 'Dever de casa', 'Você está corrigindo uma prova?', 'Nyx encontrou, no fundo da bolsa, um dever de casa que nunca entregou. O professor não está mais lá para receber.', [
  fala('quintino', 'c_nyx3_quintino', 'Pergunte a Quintino a resposta da última questão'), mata('sombra', 5, 'Teste a resposta com as sombras ao sul de Safira', em('safira', 10, 1, 122), bando('sombra', 5)), fala('nyx', 'c_nyx3_fim', 'Conte a Nyx'),
], { faz: 'laco:nyx*18', moedas: 320, itens: [['grimorio_trovao', 1]] }, { req: ['c_nyx2'] });
D('c_nyx3', `
  nyx/bravo: Não. É minha. E está em branco. Metade.
  nyx/neutro: "Questões um a nove: respondidas. Questão dez: do que é feita uma sombra?" Entreguei nunca. Fui embora na véspera.
  > Por que não respondeu?
    nyx/triste: Porque eu não sabia. E eu sempre sabia. Era mais fácil fugir de casa do que deixar em branco.
  > Você pode responder agora.
    nyx/bravo: Para quem? Ele não está mais dando aula, caso não tenha notado.
  nyx/neutro: ...O velho arquivista de Alvorada tem um livro sobre isso. Se eu for, ele faz cara de avô. Vai você.
  > Eu trago a resposta.
    nyx/neutro: Não traga a resposta. Traga uma pista. Eu ainda tenho orgulho.
    * aceita:c_nyx3
  > Deixe em branco. Tudo bem.
    nyx/triste: Para você, talvez.
`);
D('c_nyx3_quintino', `
  jogador: Do que é feita uma sombra?
  quintino/neutro: Ora. De luz. De luz que esbarrou em alguém.
  quintino/feliz: É uma pergunta de professor bom. Parece ser sobre a sombra, mas é sobre quem está no caminho.
  quintino/neutro: É para a moça de olhos de gato? Diga que eu não fiz cara nenhuma.
  jogador: O senhor está fazendo agora.
  quintino/riso: Ela não está vendo!
`);
D('c_nyx3_fim', `
  jogador: Uma pista: não é sobre a sombra. É sobre quem está no caminho.
  nyx/surpreso: ...
  nyx/neutro: "Uma sombra é feita de alguém que ficou de pé na frente da luz." É isso. É isso, não é?
  narrador: Ela escreve. A letra começa dura e vai amolecendo. Assina com o nome antigo. Risca. Assina "Nyx".
  > Ele teria dado dez.
    nyx/triste: Ele teria dado nove e meio e escrito "chegou atrasada" na margem.
  > E agora, o que você faz com isso?
    nyx/neutro: Guardo. Se um dia ele aparecer de guarda-chuva por aí, eu entrego. Com juros.
  nyx/feliz: Obrigada. Não repita que eu disse isso. Toma este almanaque. Já decorei. Os trovões dele são meio exibidos.
`);
amigo('c_soren3', 'soren', 22, 'Folga obrigatória', 'Quando foi a sua última folga?', 'Soren cuida de todo mundo. Asgerd descobriu que ninguém nunca viu o curandeiro sentado. Há uma lei contra isso.', [
  fala('asgerd', 'c_soren3_asgerd', 'Pergunte a Asgerd o que fazer'), junta('chocolate_quente', 1, 'Consiga um chocolate quente'), fala('soren', 'c_soren3_fim', 'Faça Soren se sentar', { leva: [['chocolate_quente', 1]] }),
], { faz: 'laco:soren*18', moedas: 240, itens: [['pocao_aurora', 2], ['cajado_mares', 1]] }, { req: ['c_soren2'] });
D('c_soren3', `
  soren/neutro: Folga? Eu dormi na quinta.
  jogador: Hoje é terça.
  soren/feliz: Então faz pouco tempo.
  > Você está cansado, Soren.
    soren/neutro: Estou em pé. Enquanto estou em pé, alguém pode precisar de mim. É uma conta simples.
  > E quem cuida de você?
    soren/surpreso: De mim? Ninguém está ferido aqui.
  soren/triste: Quando eu paro, eu escuto. Quando estou trabalhando, não. Prefiro trabalhar. Não é virtude. É barulho.
  > Vou perguntar a alguém que entende de cadeira.
    soren/riso: Isso soa como uma ameaça da Asgerd.
    * aceita:c_soren3
  > Está bem. Não insisto.
    soren/feliz: Obrigado. Da próxima vez, insista um pouco mais. Eu acho.
`);
D('c_soren3_asgerd', `
  asgerd/bravo: O curandeiro? Quatro anos frequentando a minha estalagem, e a cadeira dele ainda está com a etiqueta!
  asgerd/neutro: Escuta. Gente assim não aceita descanso. Aceita favor. Não diga "senta, que você está cansado". Diga "segura isto para mim".
  jogador: Segura o quê?
  asgerd/feliz: Uma caneca cheia até a borda. Ninguém consegue ficar andando com uma caneca cheia até a borda.
`);
D('c_soren3_fim', `
  jogador: Soren, segura isto para mim? Está cheio. Não pode derramar.
  soren/neutro: Claro. Eu... Está muito cheio.
  narrador: Ele olha em volta, sem poder andar. Há uma cadeira. Ele se senta, com todo o cuidado do mundo, para não derramar.
  soren/surpreso: ...
  soren/riso: Asgerd.
  jogador: Asgerd.
  narrador: O chocolate esfria devagar. Ninguém precisa dele por dez minutos inteiros. Lá fora neva sem fazer barulho.
  soren/triste: Dá para escutar.
  > E o que você escuta?
    soren/feliz: Alguém respirando do meu lado. Não é tão ruim quanto eu pensava.
`);

// ============================== livros ==============================
const L = { l_panda: ['Guia Completo do Panda', '"Capítulo 1: O panda acorda. Capítulo 2: O panda come. Capítulo 3: ver capítulo 2."|São quarenta capítulos. O último se chama "Agradecimentos ao panda".', 'livro'],
  l_previsao: ['Almanaque do Tempo de Zéfira', '"Segunda: vento. Terça: vento. Quarta: surpresa." Alguém circulou a quarta e escreveu: "era vento".', 'livro'],
  l_capivara: ['A Arte de Não Fazer Nada', '"A capivara não medita. Ela apenas não interrompe."|As outras páginas estão em branco. O livreiro garante que é de propósito e cobra o preço inteiro.', 'livro'],
  l_golem: ['Como Conversar com Pedras', '"Fale devagar. Faça uma pausa. Mais longa. Se ela responder em menos de um ano, provavelmente não é uma pedra."', 'livro'],
  l_etiqueta: ['Etiqueta à Mesa do Abismo', '"O garfo da esquerda é para a salada. O da direita é para defesa pessoal. Não troque."', 'livro'],
  l_farol: ['Memórias de um Faroleiro', '"Dizem que é um trabalho solitário. Não é. Toda noite eu falo com centenas de pessoas. Só uma palavra: aqui."', 'livro'],
  l_especiaria: ['O Livro de Contas de Samira', '"Açafrão: caro. Canela: justa. Amizade: não vendo, mas aceito propostas."', 'livro'],
  l_pinguim: ['Tricô para Bicos', 'Um manual de cachecóis com as medidas de um pescoço muito curto. Na capa interna, doze pegadas em tinta e a dedicatória: "Aos meus modelos".', 'livro'] };
const LORE = H.povo.LORE, onde = { hana: ['l_panda', 'l_capivara'], zefira: ['l_previsao', 'l_farol'], solaria: ['l_golem', 'l_panda'], forja: ['l_golem', 'l_etiqueta'], miragem: ['l_especiaria', 'l_etiqueta'], nivea: ['l_pinguim', 'l_farol'], sylva: ['l_capivara', 'l_golem'] };
for (const k in L) LORE[k] = { titulo: L[k][0], texto: L[k][1].replace(/\|/g, ' '), tipo: L[k][2], paginas: L[k][1].split('|') };
for (const r in onde) if (H.povo.LIVROS[r]) H.povo.LIVROS[r].push(...onde[r]);

// ============================== contratos da guilda ==============================
Object.assign(NOME_BICHO, { esqueleto_geada: 'esqueletos da geada', diabrete_gelido: 'diabretes gélidos', lobo_brasa: 'lobos em brasa', escorpiao_rubro: 'escorpiões rubros', olho_tempestade: 'olhos da tempestade', sombra_mare: 'afogados sem pressa' });
CACA.nivea.push('esqueleto_geada', 'diabrete_gelido'); CACA.forja.push('lobo_brasa'); CACA.miragem.push('escorpiao_rubro'); CACA.zefira.push('olho_tempestade'); CACA.hana.push('sombra_mare');
COLETA.solaria.push(['maca', 'maçãs', 6]); COLETA.nivea.push(['galhada', 'galhadas caídas', 3]); COLETA.forja.push(['escama_brasa', 'escamas em brasa', 3]); COLETA.sylva.push(['casco', 'lascas de casco', 2]); COLETA.zefira.push(['pluma_rosa', 'plumas rosadas', 4]);
})();
