// Isekai Sandbox — diálogos: a campanha, os sete reinos, os companheiros, os segredos e os livros. Formato em Historia.roteiro (js/historia.js).
'use strict';
(() => {
const D = Historia.roteiro;
/* Fio da história, para quem for escrever mais: há 312 anos Nerine puxou para Auren um rapaz que dormia no último trem. Ele fechou a primeira
   rachadura do Véu e pediu para voltar. Ela disse "amanhã" durante onze anos. Seis reinos assinaram um pacto: cortaram o nome dele em seis letras
   (R solaria, E hana, N sylva, A nivea, T forja, O miragem) para que ninguém pudesse chamá-lo. Zéfira disse não e subiu para o céu.
   Ele e o jogador estavam no MESMO trem, na mesma noite; o tempo do Véu é que é torto. Pip nasceu do chaveiro de raposa da mochila dele. */

// ================= 1. CAMPANHA — Ato 1 =================
D('p01_pip', `
  pip/surpreso: Respira! Não, péra. Primeiro tira a flor da boca. AGORA respira.
  jogador/surpreso: ...Cadê o trem?
  pip/neutro: Não sei o que é um trem. Aqui tem flor, céu, duas luas e {um passageiro|uma passageira} de cara amassada.
  pip/feliz: Notificação! Você acaba de ganhar: um guia oficial da Guardiã. Sou eu. Não aceitamos trocas.
  > Eu morri?
    pip/neutro: Morrer dá muito mais papelada. Você caiu. A Nerine amorteceu. As flores também, coitadas.
  > Eu estou sonhando?
    pip/riso: Se estiver, me sonha com uma cauda maior, por favor.
  > Você é uma raposa.
    pip/bravo: Eu sou a VOZ DO SISTEMA. ...Em formato de raposa. Fica mais fácil de carregar.
  pip/surpreso: Escuta. Ouviu? Um grito. Veio daquela moita, na beira da estrada.
  jogador: Moitas gritam aqui?
  pip/triste: Não. Por isso eu gostaria que você fosse na frente.
`);
D('p01_lyra', `
  lyra/surpreso: Ai! Não se aproxime! Eu estou... patrulhando esta moita.
  > A moita está vencendo.
    lyra/riso: Está, né? Ela começou.
  > Você está presa?
    lyra/determinado: Estou TATICAMENTE presa. É diferente.
  lyra/surpreso: Espera. Foi você que caiu do céu? Eu vi! Achei que fosse uma estrela, saí correndo e... moita.
  lyra/triste: E três gosmas. Elas estão ali atrás, fingindo que são gelatina.
  jogador: Elas estão pulando.
  lyra/determinado: Meu escudo rolou ladeira abaixo. Você segura as gosmas, eu seguro a dignidade. Combinado?
`);
D('p01_lyra2', `
  lyra/feliz: Você luta como quem nunca lutou. E ganhou! Isso é quase melhor!
  lyra/neutro: Lyra, escudeira de Solária. Escudeira é quem carrega o escudo. Eu perdi o escudo. Não espalhe.
  > {nome}. Eu dormi e perdi o meu ponto.
    lyra/surpreso: Que ponto?
    jogador: Do trem.
    lyra/surpreso: Trem é um tipo de dragão?
    jogador/riso: Mais atrasado.
  > {nome}. Como eu volto para casa?
    lyra/triste: Minha avó contava que, de vez em quando, alguém cai aqui. Ela nunca contava a parte da volta.
  lyra/determinado: Vem. Alvorada é logo ali, seguindo a estrada. A rainha sabe de tudo. Ela não dorme, sobra tempo para saber.
  pip/neutro: "Logo ali" é a medida oficial de quem mora longe.
  lyra/riso: Eu vou com você! Só preciso achar o escudo no caminho. Ele rolou para lá. Ele nunca me espera.
  * laco:lyra*3
`);
D('p02_poca', `
  lyra/feliz: Achei! Ali, na poça! ...Péra.
  narrador: A poça tem dois dedos de água. O escudo está lá no fundo. O fundo está uns dez metros abaixo.
  narrador: Em volta do escudo há listras brancas pintadas no chão. Alguém de guarda-chuva passa e desvia dele.
  jogador/surpreso: Isso é uma faixa de pedestre.
  lyra/surpreso: Uma faixa de QUÊ?
  narrador: Você enfia a mão. Água. Dois dedos. Pedra.
  > Está chovendo lá dentro.
    lyra/neutro: Está. E aqui, sol. ...Não gosto quando o tempo discorda.
  > Foi por um lugar assim que eu caí.
    lyra/surpreso: Você morava DENTRO de uma poça?
  pip/triste: Não olhem muito tempo. ...Por favor.
  narrador: Uma luz verde pisca na água. Depois, amarela. Depois, vermelha. E a poça volta a ser só uma poça.
  lyra/triste: O capitão não vai acreditar. Nem se eu levar a poça.
  * flag:poca
`);
D('p02_portao', `
  lyra/riso: Chegamos! Caí só duas vezes. O portão conta como uma.
  lyra/feliz: Bem-vind{o|a} a Alvorada! Doze torres, um castelo e a melhor broa dos sete reinos.
  jogador: Doze? Eu contei treze.
  lyra/surpreso: ...
  lyra/neutro: Conta de novo. Deu doze? Deu doze. Às vezes dá treze. A gente não comenta.
  lyra: Para ver a rainha você precisa de registro. Registro é na guilda: prédio grande na praça, placa torta.
  > Você vem comigo?
    lyra/triste: Tenho que explicar ao capitão que o escudo caiu numa poça. Para cima. Depois eu te acho. Eu sempre acho. Às vezes sem querer.
  > Quem entortou a placa?
    lyra/neutro: Treino de estocada. Próxima pergunta.
  pip/feliz: Aviso do sistema: broa detectada. Prioridade revisada. Brincadeira. Mais ou menos.
`);
D('p03_registro', `
  brites/neutro: Nome.
  jogador: {nome}.
  brites: Procedência.
  > Do céu.
    brites/neutro: Vou pôr "norte".
  > Linha Azul, sentido centro.
    brites/neutro: Vou pôr "estrangeir{o|a}". Cabe no quadradinho.
  brites: Ocupação anterior.
  jogador: Passageir{o|a}.
  brites/surpreso: ...Repete.
  jogador: Passageir{o|a}. De trem.
  brites/neutro: Já tivemos um. Antes da minha avó. A ficha dele ainda está no arquivo. A tinta sumiu do papel. Só do nome.
  brites/determinado: Esquece. Papel molha. Experiência em combate?
  > Três gosmas.
    brites/riso: Três gosmas não é experiência, é sobremesa.
  > Já peguei condução lotada às seis da tarde.
    brites/surpreso: Não faço ideia do que seja. Mas respeito essa cara.
  brites/feliz: Carimbei metade. A outra metade é prova prática: seis criaturas hostis, qualquer sabor. Traga você viv{o|a}. É a parte que eu carimbo.
`);
D('p04_volta', `
  brites/riso: Olha só. Voltou com as duas pernas. Já está na minha frente.
  brites/neutro: Registro trezentos e treze. Patente: "vamos ver".
  jogador: Trezentos e treze? Tem tão pouca gente assim?
  brites/neutro: O livro foi reiniciado uma vez. Ninguém anotou por quê. Num lugar que anota tudo.
  brites/feliz: Toma. Amuleto de novat{o|a}. Dá sorte. Eu usava no dia em que perdi a perna, e repare: só perdi uma.
  pip/feliz: Ding! Você subiu de "ninguém" para "ninguém com carimbo"!
  brites/determinado: A rainha mandou chamar. Perguntou três vezes se você disse mesmo "passageir{o|a}". Suba. Ela já espera faz tempo.
`);
D('p05_rainha', `
  rainha_helia/neutro: Aproxime-se. Mais um passo. Quero ver se você faz sombra.
  rainha_helia/feliz: Faz. Ótimo. Perdoe a grosseria, ultimamente é preciso conferir.
  > Como eu volto para casa?
    rainha_helia/triste: Essa foi a primeira pergunta dele também. Está nos diários da minha família.
  > Por que me trouxeram para cá?
    rainha_helia/triste: Foi o que ele perguntou, no segundo dia. No primeiro, só pediu água.
  jogador/surpreso: Ele quem?
  rainha_helia: Há trezentos e doze anos a Guardiã acolheu alguém como você. Dormiu num trem. Salvou os sete reinos.
  rainha_helia: Depois disso há um buraco nos registros. Um buraco de bordas retas. Não foi traça. Foi tesoura.
  rainha_helia/determinado: E hoje quem rasga o Véu assina "Rei sem Nome". Eu durmo pouco. Junto as coisas.
  rainha_helia/surpreso: ...Esse sino. É o da muralha. Elas nunca tinham passado da muralha.
  * treme:.4
`);
D('p05_depois', `
  rainha_helia/triste: Quatorze janelas se apagaram durante o ataque. Eu conto. Treze já acenderam.
  rainha_helia/neutro: A última é de um senhor que dorme cedo. Mandei conferir. Roncava.
  rainha_helia: Seis selos trancam a Cidadela de Umbral, onde o Rei mora. Cada reino pôs um guardião no seu. Abra os seis e você chega até ele.
  > E se eu só quiser voltar para casa?
    rainha_helia/feliz: O caminho de casa passa pela sala dele. Temos o mesmo interesse. É assim que se faz um tratado.
  > Por que vocês o trancaram?
    rainha_helia/neutro: Boa pergunta. Quem assinou foi a minha trisavó. O motivo está raspado. Até o fundo do papel.
  rainha_helia/determinado: Leve esta carta. Ela abre portões. Assinei três vezes, porque ninguém confia numa rainha com olheiras.
  pip/feliz: Item de missão! Não pode vender! Eu já perguntei!
`);
D('p06_sonho', `
  narrador: O balanço. O cheiro de chuva em casaco alheio. A luz fria do último vagão.
  narrador: "Próxima estação: terminal."
  rei_sombra/neutro: Você também dormiu.
  narrador: Há alguém no banco da frente. O vidro atrás dele está coberto de gotas. Nenhuma escorre.
  > Quem é você?
    rei_sombra/triste: Eu me pergunto isso todo dia. De manhã é pior.
  > Este trem vai para casa?
    rei_sombra/triste: Vai. A gente é que não.
  rei_sombra/neutro: Não junte as letras. Por favor. Da última vez que me chamaram pelo nome, eu vim.
  narrador: Ele se levanta e esquece o guarda-chuva no banco. Você abre a boca para avisar, e então...
  pip/surpreso: ACORDA! Você estava falando dormindo! Você disse: "moço, o seu guarda-chuva"!
`);
D('p06_lyra', `
  lyra/surpreso: Um homem num trem. Sem rosto?
  jogador: Com rosto. Eu é que não consigo lembrar dele.
  lyra/triste: O Caled escreveu isso, na última carta de Umbral. "Tem um homem aqui que a gente esquece de ver."
  jogador: Caled?
  lyra/neutro: Meu irmão. Outra hora.
  lyra/determinado: Decidi uma coisa! Pedi dispensa do quartel. O capitão quis saber o motivo. Eu disse que ia com {o moço|a moça} do trem.
  lyra/riso: Ele carimbou rindo. Rindo de alívio, eu acho.
  > Vai ser perigoso.
    lyra/feliz: Vai! Por isso eu trouxe lanche.
  > Você tem certeza?
    lyra/surpreso: Nenhuma! Vamos logo, antes que eu pense!
  * entra:lyra, laco:lyra*10
  lyra/determinado: Primeiro selo: Ruínas do Colosso. Dá para ir a pé. Dá para cair no caminho também, eu conheço os buracos.
  pip/feliz: Notificação: grupo formado! A altura média do grupo caiu. A culpa é minha.
`);

// ================= Ato 2 =================
D('p07_letra', `
  rainha_helia/surpreso: O selo. Dizem que o ferreiro chorou dentro do molde. Vire. Está vendo esse risco no verso?
  jogador/surpreso: Isso é um R.
  rainha_helia: Um o quê?
  jogador: Uma letra. Do meu alfabeto. Da minha língua.
  rainha_helia/neutro: Trezentos anos de sábios. Falaram em runa, constelação, pegada de galinha. E você lê como quem lê uma placa.
  pip/feliz: R! De raposa! ...De rabanete? Estou só chutando.
  rainha_helia/triste: O Colosso disse alguma coisa?
  > "Enfim, descanso."
    rainha_helia/triste: Ele ergueu esta muralha com as mãos. Nós o pusemos de guarda e fomos jantar. Vou mandar plantar um bosque ali.
  > Nada que eu entendesse.
    rainha_helia/neutro: Nem nós entendemos. Mas nós não tentamos.
  rainha_helia/determinado: Faltam cinco: Hanamori, Sylvaren, Nívea, Brasaforja e Miragem. A ordem é sua. O peso também. Durma antes de ir. Alguém precisa.
`);
D('p08_ren', `
  daimyo_ren/neutro: "Carta da rainha. Três assinaturas tremidas. Ela não dormiu." Cinco, sete, cinco. Aplausos são opcionais.
  > (Aplaudir.)
    daimyo_ren/riso: {Um estrangeiro educado|Uma estrangeira educada}. Cuidado. Eu tenho mais setecentos.
  > Sobrou uma sílaba.
    daimyo_ren/surpreso: ...Sobrou. Quarenta anos de governo e ninguém teve coragem. Obrigado. Estou ferido, mas obrigado.
  daimyo_ren: O selo está com o Oni, no portão do Bosque Rubro. Meu bisavô ordenou: "só abra para quem o fizer rir ou cair".
  daimyo_ren/triste: Fui lá uma vez. Li meus poemas. Ele chorou.
  daimyo_ren/neutro: Ajude-me com um verso. "O portão vermelho. Cem outonos sem visita." Falta a última linha.
  > "Quem é? Sou eu. Quem?"
    daimyo_ren/riso: HA! Vou usar. Vou dizer que é meu.
    * flag:haicai=1
  > "Alguém trouxe pão?"
    daimyo_ren/feliz: Comida no final. Conheci uma arqueira que terminava tudo assim. ...Deixe para lá.
    * flag:haicai=2
  > "Ele ainda espera."
    daimyo_ren/triste: Esse é bom. Não gostei de ser tão bom.
    * flag:haicai=3
  daimyo_ren/determinado: Vá. Se ele rir, poupe-o. Se não rir, também. Bons porteiros são difíceis de contratar.
`);
D('p08_letra', `
  daimyo_ren/surpreso: Você voltou inteir{o|a}. E o portão?
  jogador: Aberto.
  daimyo_ren: Ele riu?
  > Muito. Disse que foi uma bela luta.
    daimyo_ren/feliz: Então valeu os cem outonos.
  > Riu do seu poema.
    daimyo_ren/surpreso: Do... Você está mentindo. Não me conte que está mentindo.
  jogador: Achei isto no verso do selo. É um E.
  daimyo_ren/neutro: No arquivo há um decreto do meu bisavô com uma linha coberta de tinta. Esta noite raspei a tinta.
  daimyo_ren/triste: Embaixo dizia: "que me perdoe o rapaz do guarda-chuva".
  pip/triste: De novo o guarda-chuva...
`);
D('p09_thaliel', `
  anciao_thaliel/neutro: Sente-se. A última pessoa a usar esse banco calçava os mesmos sapatos que você.
  jogador/surpreso: ...Tênis?
  anciao_thaliel/surpreso: "Tênis". Isso. Eu tinha perdido essa palavra. Procurei por ela uns noventa anos.
  > A senhora conheceu o outro passageiro!
    anciao_thaliel/triste: Eu era jovem, duzentos e poucos. Ele consertou o meu telhado. Cantava errado, muito alto.
  > Como ele se chamava?
    anciao_thaliel/triste: Eu abro a boca e só sai vento. Foi assim que fizemos. Eu ajudei a fazer.
  anciao_thaliel/neutro: O selo está com uma rosa. Uma menina a plantou longe daqui e disse "já volto".
  anciao_thaliel: Leve água da Árvore. Ela não quer lutar. Ela quer que alguém tenha voltado com água. São coisas parecidas, quando demoram.
`);
D('p09_agua', `
  narrador: A água entre as raízes é morna e tem luz dentro. O regador enche sem pressa nenhuma.
  pip/surpreso: Bebi um golinho. Agora estou ouvindo as cores. O verde é fofoqueiro. É normal?
`);
D('p09_letra', `
  anciao_thaliel/feliz: O jardim parou de crescer para dentro. Senti daqui, nas raízes.
  jogador: No fim ela disse que eu tinha cheiro de chuva.
  anciao_thaliel/triste: É o melhor elogio que uma flor sabe fazer.
  jogador: A letra dela é um N.
  anciao_thaliel/neutro: Cada selo guarda um pedaço. Não me pergunte de quê. Pergunte a Zéfira. Eles disseram não. Nós dissemos sim, e em voz alta.
  > A senhora se arrepende?
    anciao_thaliel/triste: Todos os dias. Vezes trezentos e doze anos. Faça a conta quando quiser se sentir jovem.
  > Obrigad{o|a} pela sinceridade.
    anciao_thaliel/neutro: Não é sinceridade. É cansaço. Mas eles se vestem parecido.
`);
D('p10_ivarr', `
  rei_ivarr/riso: BEM-VIND{O|A} A NÍVEA! QUER SOPA? PELE DE URSO? SOPA COM PELE DE URSO?
  jogador: Eu vim pelo selo.
  rei_ivarr/triste: ...Ah.
  narrador: É a primeira vez que ele fala baixo. O palácio inteiro parece se inclinar para ouvir.
  rei_ivarr/triste: Está lá em cima, com Skaldrun. Meu filho cantava no trenó. O dragão acordou. A neve desceu.
  rei_ivarr/triste: Eirik adoeceu do frio e não cantou mais. Desde então ninguém canta em Nívea. Se o dragão ouve, acorda.
  > Talvez não tenha sido a música.
    rei_ivarr/bravo: NÃO ME DIGA O QUE NÃO FOI!
    rei_ivarr/triste: ...Trinquei outra coluna. Desculpe. Foi a música. Tem que ter sido alguma coisa.
  > Eu sinto muito.
    rei_ivarr/triste: É. Todo mundo sente. Faz frio de tanto que sentem.
  rei_ivarr/determinado: Fale com Frida, no observatório. Ela desenhou o caminho. E VOLTE. Eu não aguento receber outro trenó vazio.
`);
D('p10_frida', `
  frida/surpreso: Você vai ao ninho? DE VERDADE? Espera, segura isto, segura isto também, onde está o mapa... estou sentada no mapa.
  frida/feliz: Eu medi a respiração dele daqui! Inspira três dias, expira dois. Ele não é mau. Ele é fevereiro!
  > Ele tem algum ponto fraco?
    frida/determinado: Fogo! E, em teoria, carinho atrás da orelha. Preciso de um voluntário para a segunda parte.
  > Você não tem medo?
    frida/triste: Tenho. Mas eu tenho mais medo de não saber. É um defeito de fabricação.
  frida/neutro: Olha a asa quando ela brilhar. Conta dois. Sai de onde você estiver. E... se der, não machuca muito, tá?
`);
D('p10_letra', `
  rei_ivarr/surpreso: CHOVEU! Chuva de ÁGUA! Fiquei na varanda de boca aberta, feito peixe!
  jogador: Ele falou, antes de cair. Disse: "a primavera... então ela existe".
  rei_ivarr/triste: Um bicho daquele tamanho, com medo de que o inverno fosse para sempre.
  rei_ivarr/neutro: ...Conheço um rei assim.
  jogador: A letra no selo é um A.
  rei_ivarr/neutro: Meu tataravô fez um brinde no dia em que o fundiram. Está gravado na taça: "ao menino, que não volte a ter frio".
  rei_ivarr/surpreso: Que menino? Bebo nessa taça há quarenta anos e nunca perguntei. QUE MENINO?
`);
D('p11_octavia', `
  mestra_octavia/neutro: Você é o problema novo ou o problema velho de roupa nova?
  > O novo.
    mestra_octavia/feliz: Bom. O velho já tem fila.
  > Depende. Qual paga melhor?
    mestra_octavia/riso: Contratad{o|a}. Agora escuta.
  mestra_octavia: Titã de Latão. Última locomotiva que esta cidade fez. Montaram em pé, com punhos, para uma guerra.
  mestra_octavia/neutro: A guerra acabou numa terça. Ninguém desligou a máquina. Faltava uma assinatura.
  jogador: De quem?
  mestra_octavia/triste: Da presidente. Eu tinha acabado de assumir. Li a palavra "desligar" e não assinei. Era a coisa mais bonita que já fizemos.
  mestra_octavia/determinado: Errei. Desça à fundição, fale com a Dita e pegue o apito. Locomotiva ainda obedece a apito. Eu acho.
`);
D('p11_dita', `
  dita/neutro: O apito da Sete? Está aqui no meu pescoço. Meu pai soprava às oito, fim de turno. A cidade inteira parava.
  dita/feliz: Dois curtos e um longo. Sabe o que quer dizer? "Vamos para casa."
  > E se ele não parar?
    dita/triste: Aí você para ele. Mas apita antes. Todo mundo merece ouvir que o turno acabou.
  > Você não quer ir comigo?
    dita/neutro: Eu apertei os parafusos do peito dele. Não me peça para ver sair.
`);
D('p11_letra', `
  mestra_octavia/neutro: Assinei. Olha. "Desligar". Três anos e meio de atraso. Borrou. Minha mão não borra.
  > Ele apitou de volta.
    mestra_octavia/triste: ...Dois curtos e um longo?
    jogador: Dois curtos e um longo.
    mestra_octavia/triste: Sai da minha oficina um minuto. Não. Fica. Só não olha.
  > Ele disse "fim da linha".
    mestra_octavia/triste: É o que se diz quando todo mundo já desceu. Boa máquina.
  jogador: Tem uma letra no selo. É um T.
  mestra_octavia/neutro: Quer ver uma coisa? A planta da primeira ferrovia de Brasaforja. Sem assinatura. Só um bilhete na margem.
  mestra_octavia/surpreso: "Na minha cidade é assim, só que com mais atraso."
  pip/surpreso: Foi ELE? Ele ensinou vocês a fazer trem?!
`);
D('p12_zahira', `
  sultana_zahira/feliz: Entre. A sombra é de graça. A cadeira custa uma verdade.
  > Estou com medo.
    sultana_zahira/neutro: Moeda boa. Quase ninguém troca por menos. Sente-se.
  > Estou com saudade de casa.
    sultana_zahira/triste: ...Sente-se. Fique com o troco.
  > Esse seu chapéu é um exagero.
    sultana_zahira/riso: Ele é pago para isso! Sente-se, sente-se.
  sultana_zahira/neutro: O selo está na barriga do Devorador. Meus avós o acorrentaram com ouro, para que guardasse.
  sultana_zahira: Verme não entende ouro. Entende peso. Faz trezentos anos que ele tenta tirar aquilo das costas.
  sultana_zahira/determinado: Proposta. Você traz o selo, eu conto o que a minha família comprou no dia do pacto.
  > E se eu não voltar?
    sultana_zahira/neutro: Então eu perco um negócio. Odeio perder. Volte.
  > Por que não me conta agora?
    sultana_zahira/triste: Porque, se eu contar, talvez você não vá. E eu ainda preciso que você vá. Viu? Outra verdade. Estou generosa.
  sultana_zahira: Procure Farid, no oásis. Ele tem o sino que chama o verme.
`);
D('p12_farid', `
  farid/riso: O sino de areia! Claro! Herança do meu avô, o maior navegador do deserto. Depois de mim.
  farid/neutro: Toca uma vez, ele vem. Toca duas, ele vem bravo. Toca três, eu me mudo.
  > Você já tocou?
    farid/triste: Uma. Eu tinha nove anos. Perdi o barco, o almoço e um irmão que hoje é contador.
  > O barco navega mesmo na areia?
    farid/determinado: Navega na água, na areia e na opinião dos outros. A última é a mais seca.
`);
D('p12_letra', `
  sultana_zahira/neutro: Você voltou. Ganhei a aposta que fiz comigo. Sente-se, trato é trato.
  sultana_zahira: Cada reino que assinou o pacto recebeu alguma coisa. A forja, os trilhos. Solária, a muralha. Nós, este oásis.
  sultana_zahira/triste: E pagamos com uma pessoa só. Uma! Que preço baixo. Eu devia ter desconfiado de um preço tão baixo.
  jogador/triste: Que pessoa?
  sultana_zahira/neutro: Aí está. Não sei. Comprei a água e não ficou nem recibo.
  jogador: A letra é um O.
  sultana_zahira/triste: Não vou cobrar por nada disso. É a primeira vez. Estou me sentindo mal. É assim que vocês se sentem o tempo todo?
`);
D('p13_passageiro', `
  passageiro/neutro: Boa noite. Sabe se ainda passa?
  jogador: O quê?
  passageiro: O último. Eu sempre acho que perdi por um minuto.
  > Aqui não tem trem.
    passageiro/triste: Não. Mas o ponto é este. A gente cria o hábito.
  > Eu também estou esperando.
    passageiro/feliz: Então divide o guarda-chuva comigo. Ele é pequeno, mas já molhou muita gente.
  narrador: A chuva bate no guarda-chuva. Dois passos adiante, a praça está completamente seca.
  passageiro/neutro: Janela ou corredor?
  > Janela.
    passageiro/feliz: Janela. Claro. Dá para encostar a cabeça.
    * flag:janela
  > Corredor.
    passageiro/feliz: Corredor. Para sair depressa. Nunca adianta, né?
  passageiro/triste: Você está juntando umas letras. Eu ia pedir que parasse. Mas você tem cara de quem termina o que começa. Eu também tinha.
  jogador: Como você se chama?
  passageiro/triste: ...Olha. Parou de chover.
  narrador: Você olha para cima. Quando olha de volta, só há uma poça. E, na poça, o reflexo de um semáforo.
`);
D('p13_pip', `
  pip/triste: Eu não consegui falar. Eu SEMPRE consigo falar.
  pip/triste: Quando ele olhou para mim, lembrei de uma coisa que não é minha.
  > O que você lembrou?
    pip/surpreso: De balançar. Pendurado numa mochila. Fazendo tlim, tlim. Tinha cheiro de chuva e de salgadinho.
  > Está tudo bem?
    pip/neutro: Diagnóstico do sistema: não. Previsão do sistema: vai passar. Confiabilidade do sistema: eu.
  pip/neutro: Espírito não tem infância. Deve ser o vento. ...Vamos andando? Fala qualquer coisa. Fala da sua casa.
`);
D('p14_alba', `
  capita_alba/riso: Olha quem subiu! E sem enjoar! O último enviado de Solária batizou o meu convés!
  capita_alba/neutro: Quer saber por que moramos aqui em cima? Seis reis mandaram um papel para a minha bisavó assinar.
  capita_alba: Ela leu tudo. Era mania. No fim, perguntou: "e o rapaz?"
  capita_alba/bravo: Responderam: "que rapaz?". Já tinham assinado. Já nem lembravam. Ela cortou as âncoras da cidade na mesma noite.
  jogador/surpreso: Então vocês se lembram dele!
  capita_alba/triste: Não. Esquecimento sobe, igual fumaça. Só demora mais. A gente se lembra de ter dito não. Só não sabe mais a quê.
  capita_alba/determinado: Mas tem quem saiba. Vá ao anfiteatro, toque o sino. E, pelo vento, não fale por cima delas.
`);
D('p14_sino', `
  narrador: O sino não faz barulho. Faz silêncio. Um silêncio grande e redondo, que sai voando.
  narrador: Muito longe, alguma coisa do tamanho de uma ilha responde.
  narrador: Três notas. As três notas que tocam antes de anunciarem a estação. Você ouviu isso a vida inteira.
  jogador/triste: Esse som é da minha cidade.
  pip/surpreso: Elas aprenderam com alguém. Alguém que assobiava isso o dia todo, sem perceber.
  narrador: E, por baixo das notas, uma palavra. A baleia canta devagar. Do nome inteiro, você só alcança o erre.
`);
D('p14_depois', `
  capita_alba/neutro: E aí? O que elas disseram?
  jogador: Isto. (Você assobia as três notas.)
  capita_alba/surpreso: ...Minha avó me ninava com isso. Eu nunca soube de onde vinha.
  capita_alba/determinado: Senta, que a parte ruim é esta. Os selos não trancam a Cidadela. Trancam um nome.
  capita_alba: Cortaram em seis. Um pedaço para cada reino, para ninguém mais poder chamar o rapaz. Nem ele mesmo.
  > Isso é horrível.
    capita_alba/neutro: É. Por isso a gente mora longe.
  > Por que alguém faria isso?
    capita_alba/triste: O Véu é uma porta, e porta abre quando chamam. Sem nome, ninguém chama. Limpo. Seis assinaturas.
  capita_alba/determinado: Quando tiver as seis letras, você não vai ter uma chave. Vai ter um convite. Pense bem antes de dizer em voz alta.
`);
D('p15_conselho', `
  rainha_helia/neutro: Ponha na mesa. Um por um. Devagar.
  narrador: R. E. N. A. T. O.
  rainha_helia/surpreso: Você está chorando. O que está escrito?
  jogador/triste: É um nome. É só um nome. De gente normal.
  > (Dizer em voz alta.)
    jogador: Renato.
    narrador: Todas as velas do salão se inclinam para a mesma janela.
    rainha_helia/triste: ...Renato. Que nome gentil, para tanto medo que nós tivemos.
  > (Guardar para você.)
    jogador/determinado: Eu quero que ele ouça primeiro.
    rainha_helia/feliz: É a melhor resposta que já deram nesta sala. E nesta sala se mente muito bem.
    * flag:calou
  rainha_helia/triste: Minha família ganhou uma muralha. Eu sempre quis saber com o que pagamos.
  rainha_helia/determinado: Só uma pessoa estava lá e não assinou, porque era quem segurava a tesoura. O Portão Astral leva até ela.
  rainha_helia: Pergunte. E, quando a Guardiã chorar, espere. Depois pergunte de novo.
`);

// ================= Ato 3 =================
D('p16_nerine', `
  nerine/neutro: Você demorou. Não é queixa. Aqui o tempo é educado, espera a gente.
  nerine/feliz: Eu segurei você, lembra? Você caía, e eu corri. Foi a primeira coisa que fiz depressa em cem anos.
  > Obrigad{o|a}.
    nerine/triste: Não agradeça ainda.
  > Foi você que me trouxe?
    nerine/neutro: Não. Eu amorteci a queda. Quem puxou o trem foi ele. Ele puxa toda noite. Na sua noite, veio gente dentro.
  jogador/determinado: Eu sei o nome dele.
  nerine/surpreso: ...
  nerine/triste: Então sabe mais do que eu me permito.
  nerine/neutro: A Cidadela só se abre com o Olho do Abismo. Quem o guarda é uma mulher a quem ele fez uma promessa.
  jogador: E você? Prometeu alguma coisa a ele?
  nerine/triste: Vá ao Abismo, por favor. Quando voltar, eu respondo. Preciso de um tempo para aprender a frase.
  pip/triste: Ela nunca pede "por favor". Eu não gostei desse "por favor".
`);
D('p17_tadeu', `
  tadeu/surpreso: Cliente? CLIENTE! Não se mexe! Deixa eu arrumar a banca!
  tadeu/riso: Li "Portão do Abismo, excelente ponto, vista panorâmica" e assinei. Seis anos. Vendi dois guarda-sóis.
  > Por que você não volta?
    tadeu/triste: Com que cara? Eu disse em casa que ia ficar rico.
  > Quem mora na fortaleza?
    tadeu/neutro: A General. Passa aqui de vez em quando e compra fita vermelha. Paga certo. Não fala.
  tadeu/triste: Uma vez perguntei para que era a fita. "Para lembrar quantos eram." A lança dela tem mais de mil.
  tadeu/neutro: Se for até lá... não sei. Seja educad{o|a}. É a minha única freguesa.
`);
D('p18_carta', `
  narrador: O papel foi dobrado tantas vezes que virou pano.
  narrador: "General: achei o seu mundo no mapa do Véu. Ainda está lá, do tamanho de uma moeda. Quando eu abrir a porta, você vai primeiro. Eu prometo."
  narrador: Embaixo, em outra letra, vermelha: "Fui conferir. A moeda se apagou há duzentos anos. Não contem a ele que eu sei."
  jogador/triste: Ela sabia. Ela sabia o tempo todo.
  pip/triste: Então por que ela ainda lutava por ele?
  > Porque ele cumpria uma promessa. E ela não quis estragar.
    pip/triste: Isso é a coisa mais triste e mais educada que eu já ouvi.
  > Porque os dois não tinham para onde voltar.
    pip/triste: Aí é melhor não voltar acompanhad{o|a}. É, eu entendo.
  narrador: Você dobra a carta nas mesmas dobras. O Olho do Abismo está quente na sua mão, como uma pedra que ficou ao sol.
`);
D('p19_nerine', `
  nerine/triste: Eu ensaiei. Vou errar do mesmo jeito.
  nerine/neutro: O Véu rachou, e eu era nova nisto. Chamei a primeira pessoa que estava entre um lugar e outro: um rapaz dormindo num trem.
  nerine: Ele fechou a rachadura com as próprias mãos. Depois perguntou quando podia ir para casa. Eu disse: "amanhã".
  nerine/triste: Eu disse "amanhã" durante onze anos.
  jogador/bravo: Por quê?
  nerine/triste: Porque abrir a porta para ele rasgaria a porta para todos. E eu não tive coragem de contar. Então os reis tiveram uma ideia, e eu tinha a tesoura.
  nerine: Sem nome, ele não podia ser chamado. Nem morrer. Nem partir. Eu disse a mim mesma que também não ia doer.
  > Você podia ter contado a verdade.
    nerine/triste: Podia. "Não tem volta." São três palavras. Carreguei sozinha para poupá-lo, e elas pesaram nele assim mesmo.
  > Eu não sei se teria feito diferente.
    nerine/surpreso: Isso é mais gentil do que eu mereço. Guarde um pouco para ele.
  pip/triste: Nerine. O chaveiro. A raposinha da mochila. Era dele, não era?
  nerine/triste: Caiu no chão no dia em que cortamos. Tão pequena. Eu não aguentei o silêncio. Então soprei.
  pip/surpreso: Eu sou... um BRINDE?
  nerine/feliz: Você é a única coisa que eu fiz por saudade, e não por medo.
  nerine/neutro: Leve a minha estrela. Com o nome e com ela, o trem pode parar aqui. Uma vez. Com um lugar.
  jogador: Um lugar.
  nerine/triste: Um. Eu sinto muito. ...Viu? Frase curta. Consegui.
`);

// ================= Ato 4 =================
D('p20_vespera', `
  rainha_helia/neutro: Estamos todos aqui. Não acontecia desde aquele dia. Naquele dia, trouxeram penas e tinta.
  rei_ivarr/riso: EU TROUXE SOPA!
  mestra_octavia/determinado: Meus canhões cobrem a ponte. Quarenta minutos de pressão. Não enrole na entrada.
  sultana_zahira/feliz: Miragem cuida dos feridos. De graça. Por favor, não espalhem, eu tenho uma reputação.
  daimyo_ren/neutro: "Amanhã, talvez. O guarda-chuva na porta. Que chova só lá." Contei nos dedos. Três vezes.
  anciao_thaliel/triste: Diga a ele que o telhado nunca mais vazou.
  capita_alba/riso: Zéfira desceu. Inteira. Está ali fora, fazendo sombra no seu castelo, majestade. De nada.
  rainha_helia/determinado: Desta vez nenhum de nós pede que você resolva. Vamos juntos até a ponte. Depois da ponte... desculpe. É você.
  > Obrigad{o|a} por virem.
    rainha_helia/feliz: Devíamos ter vindo há trezentos e doze anos. O trânsito estava terrível.
    pip/riso: Ela fez uma piada! A rainha fez uma piada! Alguém anota!
  > E se eu escolher ir embora?
    rainha_helia/triste: Então vá. Ninguém nesta sala vai esconder a porta de novo.
`);
D('p21_atendente', `
  vendedora_eco/neutro: Boa noite. Vai querer sacola?
  jogador/surpreso: Que lugar é este?
  vendedora_eco/neutro: Boa noite. Vai querer sacola?
  > Vou, por favor.
    vendedora_eco/surpreso: ...Ninguém nunca quis. Eu não tenho. Ele não se lembrou das sacolas.
  > Não, obrigad{o|a}.
    vendedora_eco/triste: Obrigada, volte sempre. ...Volte mesmo. Por favor.
  vendedora_eco/triste: Ele se lembrou do meu uniforme. Do meu cabelo. Do meu rosto, não. Então eu não sei se tenho um. Tenho?
  > Tem. Cansado e gentil.
    vendedora_eco/feliz: Cansado e gentil. Vou anotar. Vou anotar em tudo.
    * flag:atendente
  > Tem, sim. Parece com o de alguém que eu conheço.
    vendedora_eco/feliz: Então alguém se lembrou. Que bom. Deve ser isso, existir.
    * flag:atendente
  vendedora_eco/neutro: Cuidado na estação. Os ruídos são coisas que ele esqueceu pela metade. Fazem barulho porque não sabem o final.
`);
D('p21_chefe', `
  chefe_estacao/neutro: Afaste-se da faixa amarela.
  jogador: Que horas passa o trem?
  chefe_estacao: Zero hora e quarenta e sete. Agora são zero hora e quarenta e seis. Sempre são.
  jogador: Eu conheço essa torre. Vi em Alvorada. Eu contei treze torres.
  chefe_estacao/triste: Quando a saudade dele aperta, a cidade vaza.
  chefe_estacao/neutro: Ele desce toda noite. Senta no último vagão e espera o minuto virar. Deixou uma coisa no banco. Não deixa ninguém tirar.
  > O senhor se lembra dele, antes?
    chefe_estacao/triste: Lembro de um rapaz correndo na escada, com a porta fechando. Eu segurei a porta. Às vezes acho que não devia ter segurado.
  > Posso entrar no vagão?
    chefe_estacao/neutro: Está aberto. Sempre esteve. Ninguém nunca pergunta, todo mundo acha que está fechado.
`);
D('p22_vagao', `
  narrador: Bancos azuis. Anúncio de curso de inglês. No vidro, a marca de uma testa encostada.
  narrador: Num banco, um guarda-chuva de cabo torto. Você conhece esse guarda-chuva.
  jogador/surpreso: Eu vi isso cair. Ontem. No trem de ontem.
  narrador: Havia um rapaz dormindo na sua frente. Fone de ouvido, mochila no colo, uma raposinha pendurada no zíper.
  narrador: O guarda-chuva escorregou. Você pegou e pôs de volta no banco. O casaco dele também tinha caído. Você cobriu as pernas dele.
  narrador: Depois, você também dormiu.
  jogador/triste: Para mim foi ontem à noite.
  narrador: Debaixo do guarda-chuva há um bilhete. Zero hora e quarenta e seis. A mesma data do seu.
  > (Levar o guarda-chuva.)
    narrador: Trezentos e doze anos. Ele ainda está molhado.
    * flag:guardachuva
  > (Ajeitar o cabo e deixar no banco.)
    narrador: Você ajeita o cabo, do mesmo jeito que ontem.
`);
D('p22_pip', `
  pip/triste: Vocês dormiram no mesmo trem. E ele acordou trezentos anos antes.
  jogador/triste: Se eu tivesse acordado primeiro...
  pip/neutro: Seria você na torre. E ele aqui, com uma raposa chata no ombro.
  > Você não é chato, Pip.
    pip/feliz: Eu sou um pouco. Está no manual.
  > Vamos buscar ele.
    pip/bravo: Vamos. Eu quero o meu zíper de volta. Brincadeira. Quer dizer...
  pip/triste: Só me faz um favor? Se tiver mesmo um lugar só no trem... não decide hoje. Decide na hora. Hoje, não.
`);
D('p23_interfone', `
  narrador: Bzzzt.
  rei_sombra/neutro: ...Quem é?
  > Entrega.
    rei_sombra/surpreso: Eu não pedi nada.
    rei_sombra/triste: ...Eu ia gostar de ter pedido.
  > {nome}. Do trem.
    rei_sombra/surpreso: Do trem. Ninguém diz isso tão bem há muito tempo.
  jogador: Eu tenho uma coisa sua.
  rei_sombra/triste: Não diga. Se você disser o nome aqui, eu me lembro de tudo de uma vez. Trezentos e doze anos, de uma vez.
  rei_sombra/neutro: Falta um rasgo. Um só, e o trem passa. Eu quero chegar antes que a minha mãe perceba que eu não cheguei.
  jogador/triste: Mais um rasgo e Auren inteira cai junto.
  rei_sombra/bravo: Eu SEI. ...Eu sei. Eu parei de fazer essa conta. É assim que se vira rei.
  rei_sombra/neutro: O elevador está quebrado. Sempre esteve. Suba pela rampa. Se é para alguém me parar, que seja alguém da mesma linha.
  * flag:interfone
`);
// Conversas que o chefe final abre nas viradas de fase (chefes.js chama por estas chaves)
D('rei_fase2', `
  rei_sem_nome/triste: Eu paro, sabia? De tempos em tempos eu paro. Aí passa um século e eu começo de novo.
  rei_sem_nome/neutro: Você ainda se lembra da cor do seu lençol?
  > Lembro.
    rei_sem_nome/triste: No começo a gente lembra. Eu perdi a do meu num inverno. Procurei a cor em sete reinos.
  > Não penso nisso. Penso em quem está comigo.
    rei_sem_nome/surpreso: ...Sorte a sua. Eu olhei tanto para trás que nunca vi quem estava do lado.
  rei_sem_nome/bravo: Olhe esta cidade! Refiz prédio por prédio, de cabeça! Diga que está igual. DIGA QUE ESTÁ IGUAL!
`);
D('rei_fase3', `
  rei_sem_nome/triste: Trezentos e doze anos. Sabe quantas vezes alguém perguntou por mim?
  > Eu estou perguntando.
    rei_sem_nome/surpreso: ...
    rei_sem_nome/triste: Você chegou tão tarde. Não é culpa sua. É só tarde.
  > Há um farol em Zéfira aceso para você até hoje. | se feita:z1_farol
    rei_sem_nome/surpreso: Aquela luz? ...Aquela luz era para MIM? Eu achei que fosse para algum navio.
  > A Alva está aqui. Ela leu o que você escreveu na pedra. | se feita:c_nyx2
    rei_sem_nome/surpreso: Alva. A que apagava as velas. ...Alva. Eu tinha prometido não esquecer.
  > Tem uma folha sua na Árvore. Um menino diz "oi, moço" para ela todo dia. | se flag:broto_sabe
    rei_sem_nome/surpreso: Todo dia?
  rei_sem_nome/triste: Pare. Pare de me dizer essas coisas agora. Agora não dá mais tempo de merecer.
  rei_sem_nome/bravo: Atenção. A porta está se fechando.
`);
D('p24_rei', `
  rei/triste: Renato. É. Era isso. Minha mãe gritava da janela: "Renatô!" O prédio inteiro ouvia. Eu morria de vergonha.
  jogador: Eu estava no banco da frente.
  rei/surpreso: ...Foi você. Eu acordei com o casaco nas pernas e não sabia de quem tinha sido a gentileza.
  rei/triste: Pensei nisso durante trezentos anos. Foi a última coisa boa antes de tudo.
  [flag:guardachuva] jogador/feliz: Moço. O seu guarda-chuva.
  [flag:guardachuva] rei/riso: Meu... Está chovendo lá? Estava chovendo quando eu saí.
  [!flag:guardachuva] jogador: O seu guarda-chuva ainda está no banco. Eu ajeitei o cabo.
  [feita:p18_general] rei/triste: A General sabia, não sabia? Que o mundo dela já tinha acabado. Ela nunca me contou. Eu nunca mereci ela.
  rei/triste: Eu machuquei muita gente. Não vou dizer que amanhã eu conserto. Detesto essa palavra.
  narrador: Três notas no alto-falante. O trem chega. De verdade, desta vez. Uma porta aberta, uma luz acesa.
  nerine/triste: Quando essa porta fechar, o Véu fecha com ela. Quem estiver de um lado fica desse lado.
  = escolha
  rei/neutro: Um lugar. Decide você. Eu não confio mais em mim para decidir portas.
  > Me dá um minuto.
    rei/feliz: Pode pegar. Aqui sempre são zero hora e quarenta e seis.
    pip/triste: Eu não vou influenciar. Vou só ficar aqui. Sendo fofo. Em silêncio. De propósito.
    -> escolha
  > "Vai você. A sua mãe está esperando." (Ficar em Auren e fechar o Véu) -> ficar
  > "Eu preciso ir para casa." (Voltar no último trem) -> voltar
  = ficar
  rei/surpreso: E a sua casa?
  > Eu tenho uma raposa, uma escudeira e uma cama na guilda.
    pip/surpreso: {Ele|Ela} me contou como CASA! Vocês ouviram? Como CASA!
  > Alguém precisa ficar para lembrar.
    rei/triste: É. Faz diferença. Você não imagina quanta.
  rei/neutro: Como você se chama?
  jogador: {nome}.
  rei/feliz: {nome}. Eu vou dizer todo dia, em voz alta. Para não acontecer com você. Eu prometo, e eu sei o que custa prometer.
  pip/triste: Renato? Obrigado pelo zíper.
  rei/surpreso: ...A raposinha? Você FALA?
  pip/feliz: MUITO!
  narrador: A porta apita. Ele corre, como sempre correu. Senta na janela. Encosta a testa no vidro.
  narrador: Zero hora e quarenta e sete.
  * final:ficar
  -> fim
  = voltar
  rei/feliz: Vai. Claro que vai. Alguém tem que contar para eles que a cidade ainda está lá.
  jogador/triste: E você?
  rei/neutro: Passei trezentos anos tentando sair daqui. Nunca olhei direito para onde eu estava. Tem um telhado em Folhalta que eu queria ver.
  pip/triste: Eu não posso ir. Sou feito daqui. Mas espera. Estende a mão.
  narrador: Na sua palma, um chaveiro. Uma raposinha de metal, ainda morna.
  pip/feliz: Quando balançar, sou eu falando. Eu falo muito. Vai balançar bastante.
  [conhece:lyra] lyra/triste: Eu não estou chorando! É o vento! O vento daqui de dentro!
  [conhece:lyra] lyra/determinado: Continência, {nome}. ...Está certo assim? Eu não estou enxergando nada.
  rei/feliz: Ei. Janela ou corredor?
  [flag:janela] jogador/riso: Janela.
  [!flag:janela] jogador/riso: Hoje? Janela.
  narrador: A porta fecha. O balanço. O cheiro de chuva em casaco alheio. Zero hora e quarenta e sete.
  * final:voltar
`);
// Só para quem voltou: a segunda queda
D('p25_queda', `
  pip/surpreso: ...Oi.
  jogador/surpreso: Pip?
  pip/neutro: Notificação: você caiu do céu. De novo. Nas mesmas flores. Elas estão pensando em se mudar.
  jogador: Eu só fechei os olhos um minuto.
  pip/riso: É o que todos dizem. Quer dizer, os dois.
  pip/feliz: Vem! A Lyra está em Alvorada. Ela fez um discurso de despedida tão bonito. Ela vai ficar FURIOSA.
`);
D('p25_lyra', `
  ? final:voltar -> voltou
  lyra/feliz: Aí está você! Fiz uma lista do que a gente faz quando o mundo não está acabando. Tem um item só: "dormir".
  jogador: Nenhum rasgo hoje?
  lyra/riso: Nenhum! Azul de ponta a ponta! A rainha tirou o dia de folga e ninguém sabia o que fazer. Ela nunca tinha tirado!
  narrador: Num outro lugar, às zero hora e quarenta e sete, alguém desce sozinho numa estação. Chove.
  narrador: Ele abre um guarda-chuva de cabo torto, olha para cima e diz um nome. O seu.
  pip/surpreso: Sentiu isso? Alguém te chamou.
  lyra/neutro: E aí? Para onde agora?
  > Para onde tiver estrada.
    lyra/determinado: Ótimo! Eu conheço uma que cai num rio! Literalmente!
  > Primeiro, broa.
    lyra/riso: Eu sabia que tinha escolhido o lado certo da história!
  * entra:lyra
  -> fim
  = voltou
  lyra/surpreso: ...Não. NÃO. Você?! Eu CHOREI! Eu fiz um DISCURSO! Tem uma estátua encomendada!
  jogador: Eu dormi no trem.
  lyra/bravo: DE NOVO?!
  jogador/riso: Eu cheguei em casa. Abracei todo mundo, comi, paguei uma conta. Uns dias depois, voltando do trabalho, fechei os olhos só um instante.
  pip/feliz: Aviso do sistema: eu disse que ia balançar.
  lyra/neutro: Mas o Véu não rasgou. A Nerine jura. Ela diz que agora é outra coisa. Uma porta com horário. Ela chamou de "baldeação".
  jogador: E o Renato?
  lyra/riso: Em Folhalta, consertando telhado e cantando errado! A anciã não para de sorrir. Está assustando as crianças.
  lyra/feliz: Então... até o próximo trem? Vem. Eu ainda te devo uma broa.
  * entra:lyra
`);

// ================= 2. OS SETE REINOS =================
// ----- Solária -----
D('s1_pao', `
  zulmira/triste: O sino do pão toca às seis, meu bem. Quem mora depois da muralha não escuta. Fica sabendo do pão pelo cheiro, e o cheiro chega frio.
  zulmira/neutro: Eu ia levar. Mas a farinha acabou e o joelho também.
  > Eu trago o trigo.
    zulmira/feliz: Dez feixes, lá das lavouras. E não pisa na lavanda do seu Otelo, que ele chora.
    * aceita:s1_pao
  > Agora não posso.
    zulmira/neutro: Pode sim, só que mais tarde. A fome também é paciente, coitada.
`);
D('s1_fornada', `
  zulmira/feliz: Olha esse trigo! Isso não é trigo, é ouro com vergonha!
  zulmira/riso: Trinta anos de forno e ainda acho mágica. Você põe pó e água, espera, e sai uma coisa que abraça a gente por dentro.
  zulmira/neutro: Leva para três moradores. Não diz que é caridade. Diz que eu errei a conta e sobrou.
`);
D('s1_entrega', `
  jogador: A Zulmira errou a conta. Sobrou pão.
  @/surpreso: De novo? Essa mulher não acerta uma conta desde que eu nasci.
  @/feliz: ...Diz a ela que o meu também "sobrou" outro dia. Meia dúzia de ovos. Ela sabe onde.
`);
D('s1_fim', `
  jogador: Entreguei. Ninguém acreditou na conta errada.
  zulmira/riso: Claro que não! Mas aceitaram, não aceitaram? A mentira era a cestinha, meu bem. O pão é que era o pão.
  zulmira/neutro: Quando você caiu do céu, sabe o que eu pensei? "Esse aí não jantou."
  zulmira/feliz: Toma. Torta. Também sobrou.
`);
D('s2_placa', `
  quintino/neutro: Falta uma linha na placa da Primeira Rainha. Eu sempre disse que era ferrugem.
  quintino/triste: Bronze não enferruja. Tenho quarenta anos de arquivo e sei disso desde o primeiro dia.
  > Por que nunca investigou?
    quintino/triste: Porque um arquivista guarda o que existe. Investigar é admitir que alguém tirou.
  quintino/determinado: Você não é daqui. Pode perguntar sem perder o emprego. Quer olhar por mim?
  > Quero.
    quintino/feliz: Leve papel e carvão. E, se alguém perguntar, você está desenhando os peixes.
    * aceita:s2_placa
  > Hoje não.
    quintino/neutro: A placa espera. É o que ela faz de melhor.
`);
D('s2_estatua', `
  narrador: "À Primeira Rainha, que ergueu a muralha, fechou o céu e deu de comer a sete reinos."
  narrador: Abaixo, uma faixa lixada. Você esfrega o carvão no papel. Três palavras voltam, muito fracas.
  narrador: "...e ao rapaz..."
  pip/triste: Lixaram bem lixado. Dá para ver que a pessoa parou no meio e depois continuou.
`);
D('s2_ferraz', `
  jogador: Mestre Ferraz! A sua família fundiu a placa da rainha?
  ferraz/surpreso: HEIN? Que praga na galinha?
  jogador: A PLACA! DA RAINHA!
  ferraz/neutro: Ah. A placa. Foi o avô do avô do meu avô. Tenho o molde lá atrás. Uso para esquentar pão.
  ferraz/triste: Ele guardou escondido. Passou a vida surdo dos dois ouvidos. Diziam que era o martelo. Eu acho que ele não queria mais ouvir ordem.
  ferraz/determinado: Leva para o arquivista. Mas devolve. O pão fica bom nele.
`);
D('s2_fim', `
  quintino/surpreso: O molde inteiro... "e ao rapaz que veio de longe e não pôde voltar. Que a cidade se lembre por ele".
  quintino/triste: "Que a cidade se lembre." E eu chamando de ferrugem.
  > Agora está nos registros.
    quintino/determinado: Agora está. Página nova, letra grande. Se quiserem raspar, vão ter que raspar a mim primeiro.
  > O senhor vai contar à rainha?
    quintino/feliz: Vou deixar o livro aberto na página certa, na mesa dela, às três da manhã. Ela vai achar sozinha. Gosta mais assim.
`);
D('s3_gil', `
  gil/determinado: É um ELMO. Só que também faz sopa.
  gil/neutro: Eu vou ser cavaleiro. Já tenho o elmo, já tenho a coragem e já sei cair. Só falta a espada.
  > E a sua mãe sabe?
    gil/triste: Ela diz que cavaleiro vai embora e não volta. Eu vou ser um dos que voltam. Alguém tem que ser.
  > Quer que eu fale com o ferreiro?
    gil/surpreso: DE VERDADE? Uma de madeira serve! Mas de madeira BRAVA!
  gil/determinado: Se você me ajudar, eu te dou metade do meu reino. Meu reino é o galinheiro.
  > Fechado.
    gil/feliz: Você acaba de ganhar nove galinhas! Quer dizer, quatro e meia!
    * aceita:s3_gil
  > Fica para outro dia, cavaleiro.
    gil/neutro: Tudo bem. Eu treino cair mais um pouco.
`);
D('s3_ferraz', `
  jogador: Mestre, preciso de uma espada de madeira brava.
  ferraz/surpreso: ÁGUA na FRADA? Fala do outro lado!
  jogador: ESPADA! DE MADEIRA! PARA O GIL!
  ferraz/feliz: Ah, o panelinha! Esse menino vem aqui todo dia me perguntar se o aço dói.
  ferraz/neutro: Lixei as pontas. Três vezes. Diz que é de carvalho centenário. É perna de cadeira, mas a cadeira era boa.
`);
D('s3_treino', `
  jogador: Carvalho centenário. Muito brava. Já mordeu dois.
  gil/surpreso: ...
  gil/feliz: Ela tem até uma lasca de batalha!
  gil/determinado: Primeira missão! Tem gosma no portão! Eu fico em cima do muro gritando "ISSO!" e você faz a parte de lutar!
  jogador/riso: Plano perfeito.
`);
D('s3_fim', `
  gil/feliz: Eu gritei "isso" vinte e duas vezes! Fiquei sem voz! Foi a melhor batalha da minha vida!
  gil/neutro: Mas eu vi uma coisa. Quando a grande pulou, você ficou com medo. Deu para ver.
  > Fiquei mesmo.
    gil/surpreso: E lutou assim mesmo?! Então dá para fazer as duas coisas juntas? Ninguém me CONTOU!
  > Você também ficou?
    gil/triste: Um pouquinho. Mas eu fiz barulho, e aí o medo não conseguiu falar.
  gil/feliz: Toma. É a capa do meu pai. Ela é grande demais para mim. Por enquanto.
`);
// ----- Hanamori -----
D('h1_cha', `
  okiku/neutro: A segunda xícara é da visita das onze. Ela nunca aparece. O chá, sim, desaparece.
  > A senhora não tem medo?
    okiku/riso: De quem bebe chá e lava a xícara? Minha filha faz pior, e está viva.
  > Pode ser um ladrão.
    okiku/riso: Ladrão de chá que deixa a almofada arrumada? Eu ofereceria emprego.
  okiku/triste: Só queria saber se está do gosto dela. Uma pessoa pode passar anos servindo açúcar errado.
  okiku: Traga lavanda para mim, e esta noite espere comigo. Eu cochilo cedo.
  > Eu espero.
    okiku/feliz: Cinco ramos. Dos que cheiram a domingo.
    * aceita:h1_cha
  > Talvez outra noite.
    okiku/neutro: Ela também diz isso, eu acho.
`);
D('h1_xicara', `
  okiku/feliz: Cheiram a domingo mesmo. Você tem bom nariz para gente triste.
  okiku/neutro: Volte de noite. Sente-se do lado da janela e não fale. Eu vou fingir que estou dormindo. Sou péssima nisso.
`);
D('h1_fantasma', `
  narrador: Onze horas. Dona Okiku ronca de mentira. O vapor da segunda xícara entorta, sem vento.
  narrador: Alguém está sentado ali. Uma moça de quimono antigo, transparente nas bordas, com o cabelo molhado de lago.
  jogador: ...O chá está bom?
  narrador: Ela pensa um pouco. Faz que sim com a cabeça. Depois junta os dedos: só um pouquinho mais de açúcar.
  narrador: Ela aponta para a velha que finge roncar. Põe a mão no peito. Quando você pisca, sobra uma xícara limpa.
  pip/surpreso: Eu não gritei. Quero que isso conste nos registros. Eu não gritei.
`);
D('h1_fim', `
  okiku/neutro: Eu não vi nada, estava dormindo. Muito. ...E então?
  jogador: Ela gosta. Só pediu um pouco mais de açúcar.
  okiku/surpreso: Mais açúcar.
  okiku/triste: Minha irmã Ume tomava com três colheres. O lago a levou aos dezenove. Cinquenta anos que eu ponho duas, para a visita não achar que somos exageradas.
  okiku/feliz: Três colheres. Que menina teimosa. Três colheres!
`);
D('h2_mascara', `
  tenko/feliz: Perdi três máscaras! Ou escondi. Ou elas fugiram. Escolhe a que você achar mais legal.
  > Onde você as viu por último?
    tenko/riso: Uma tava brava no portão grande, uma tava rindo dentro da água que cai, uma tava chorando atrás do castelo.
  > Você não devia estar em casa?
    tenko/neutro: Eu ESTOU em casa. A minha casa é grande. Tem uma cidade dentro.
  tenko/feliz: Se você achar as três, eu mostro uma coisa que gente grande não vê!
  > Vou achar.
    tenko/riso: Quem não olhar pra trás é a mulher do sapo!
    * aceita:h2_mascara
  > Agora não dá.
    tenko/neutro: Hm. Você tem cheiro de "daqui a pouco".
`);
D('h2_a', `
  narrador: A máscara da raiva está pendurada bem no alto, onde criança nenhuma alcançaria.
  pip/surpreso: Tem pegadinha aqui. Quatro patas, depois duas, depois quatro. Tá. Eu não vou dizer nada.
`);
D('h2_b', `
  narrador: A máscara do riso gira na água atrás da cascata. Quando você a pega, por um instante, ela está quente.
  pip/riso: Ela está rindo de você. Eu também, mas ela começou.
`);
D('h2_c', `
  narrador: A máscara do choro está deitada sobre uma pedra lisa, com uma flor ao lado. É um túmulo pequeno, sem nome.
  narrador: A flor é de hoje.
`);
D('h2_fim', `
  tenko/feliz: As três! Você não pôs nenhuma na cara, né? A brava morde.
  jogador: A que chorava estava num túmulo.
  tenko/triste: Era da minha amiga. Ela era gente. Gente dura tão pouco. Eu fui brincar um instantinho e, quando voltei, ela tinha neta.
  > Você é uma raposa.
    tenko/surpreso: Psiu! ...É. Promete que não conta?
    jogador: Prometo.
    tenko/riso: Cinco caudas! Se contar, eu entro no seu sonho e sento em cima!
  > Você tem saudade dela.
    tenko/neutro: Todo dia. Mas aí eu ponho a do riso, porque ela gostava mais dessa.
  tenko/feliz: Toma! Isto aqui era do avô dela. Corta coisa. Eu só uso para abrir melancia.
`);
D('h3_dojo', `
  jubei/neutro: Aluno. Humpf. O último ficou onze anos e saiu achando que sabia. Hoje ele vende guarda-sol.
  jubei: Eu ensino um golpe. Primeiro você ouve. Depois você ouve de novo. Aí não precisa mais do golpe.
  > E se eu tiver pressa?
    jubei/riso: Então aprenda duas vezes mais devagar.
  > Quero tentar.
    jubei/neutro: Sinto o seu pé. Está virado para a porta. Honesto, o seu pé.
  jubei/determinado: Há lanternas vivas na trilha do sul. Vença cinco. Depois me diga uma coisa: que som elas fazem antes de atacar?
  > Eu vou.
    jubei/feliz: Vá. E pare de respirar pela boca, parece uma chaleira.
    * aceita:h3_dojo
  > Hoje, não.
    jubei/neutro: Pronto. Já ouviu alguma coisa: a si mesm{o|a}. Não é pouco.
`);
D('h3_licao', `
  jubei/neutro: E então? Que som elas fazem antes de atacar?
  > Um estalo, como madeira.
    jubei/neutro: Isso é depois. Antes do antes.
    jogador: ...Nenhum. Elas param de fazer barulho.
    jubei/feliz: Ah.
  > Nenhum. O bambu fica quieto.
    jubei/feliz: Ah. Você ouviu mesmo.
  > Eu estava gritando, não ouvi.
    jubei/riso: HÁ! Primeira resposta honesta em trinta anos! O silêncio, {tolo|tola}. Elas fazem silêncio.
  jubei/neutro: Tudo que vai doer faz silêncio antes. Lanterna, gente, reino. Quando a sala ficar quieta demais, é ali.
  jubei/feliz: Leve esta. Era para o meu herdeiro. Ele prefere guarda-sol.
`);
// ----- Sylvaren -----
D('y1_rega', `
  irial/triste: Você esteve no jardim. Eu sei, o vento trouxe. Cheirava a rosa molhada.
  irial: Eu tinha seis anos. Achei uma mudinha quase morta e plantei longe, num lugar bonito. Prometi: "já volto com água".
  irial/triste: Minha mãe adoeceu naquela tarde. Virei curandeira. Duzentos e oitenta anos, e eu nunca voltei. Quem volta depois de tanto tempo?
  > Ela ia gostar que você voltasse.
    irial/triste: Minhas pernas não descem mais a Árvore. Mas eu tenho uma muda. Filha da filha dela.
  irial/determinado: Planta por mim? No mesmo lugar. E diz... você sabe. Diz que eu me atrasei.
  > Eu digo.
    irial/feliz: Regue primeiro, plante depois. Eu fiz ao contrário.
    * aceita:y1_rega
  > Preciso me preparar.
    irial/neutro: Claro. O que são mais uns dias.
`);
D('y1_jardim', `
  narrador: No meio dos espinhos secos, um círculo de terra escura e fofa. Como se alguém tivesse deixado lugar.
  jogador: A Irial pediu desculpa. Ela disse que se atrasou.
  narrador: Você rega. Você planta. Um botão se abre antes mesmo de você se levantar.
  pip/triste: Ela não estava com raiva. Ela só estava com sede.
`);
D('y1_fim', `
  irial/surpreso: Floresceu? Na hora?
  jogador: Antes de eu me levantar.
  irial/triste: Teimosa. Eu disse "já volto" e ela acreditou. Trezentos anos acreditando.
  irial/feliz: Leve este arco. Foi feito de um galho que caiu na noite em que plantei a primeira. Ele também esperou bastante.
`);
D('y2_cogumelo', `
  muru/neutro: Shh. Estão em votação. ...Aprovado! Por seis a um. O azul é sempre do contra.
  > Votaram o quê?
    muru/determinado: Uma reclamação formal contra a anciã. Pisaram na assembleia. Duas vezes. De bota!
  > Você está bem?
    muru/riso: Eu? Nunca estive tão bem acompanhado!
  muru/neutro: Eles pedem representação. Seis cogumelos-lume, um de cada clareira. Pergunte antes de colher. É questão de educação.
  > Vou convocar os representantes.
    muru/feliz: O amarelo mandou dizer que gosta de você. Cuidado, ele diz isso a todos.
    * aceita:y2_cogumelo
  > Preciso ir. Rápido.
    muru/neutro: Eles disseram que você diria isso.
`);
D('y2_conselho', `
  muru/feliz: Quórum! Temos quórum! Silêncio no tronco!
  muru/neutro: O pequeno propõe guerra. O gordo propõe adubo. O azul se opõe às duas coisas e também à cadeira.
  > Proponho uma placa: "Cuidado, assembleia".
    muru/surpreso: ...Eles estão aplaudindo. É assim que eles aplaudem: soltam pó. Prende a respiração.
    * flag:placa
  > Proponho que mudem de lugar.
    muru/triste: O azul te chamou de uma coisa que eu não vou traduzir.
  muru/determinado: Leve a ata para a anciã. Leia com voz grave. Eles pediram voz grave.
`);
D('y2_thaliel', `
  jogador/determinado: "Nós, abaixo assinados com pó, viemos manifestar profundo desagrado com a bota."
  anciao_thaliel/surpreso: ...
  anciao_thaliel/riso: Eu pisei! Terça-feira! Achei que ninguém tinha visto!
  anciao_thaliel/feliz: Diga que lamento. Vou andar descalça na clareira. E mandar a bota para eles, para que decidam o destino dela.
  > Eles falam mesmo com o Muru?
    anciao_thaliel/neutro: Muru perdeu a família na febre das folhas. Depois disso, começou a ouvir cogumelos. Se falam, não sei. Que fazem companhia, eu vejo.
  > A senhora leva isso a sério.
    anciao_thaliel/neutro: Já deixei de ouvir alguém uma vez, porque era mais fácil. Custou caro. Hoje eu ouço até cogumelo.
`);
D('y2_fim', `
  jogador: A anciã pediu desculpas. E mandou a bota.
  muru/surpreso: A BOTA! Senhores! Senhores, ordem! ...Decidiram perdoar. Por sete a zero!
  muru/triste: Até o azul. O azul nunca votou a favor de nada.
  muru/feliz: Eles perguntam se você volta para jantar. Eu também estou perguntando. É mais fácil quando eles perguntam primeiro.
`);
D('y3_folha', `
  broto/neutro: Tô procurando uma folha. Todo mundo de Folhalta tem uma, com o nome escrito. A minha é ali, ó. Com um bichinho comendo o "B".
  broto/surpreso: Lá no topo tem uma sem nome. Grandona! Eu perguntei de quem é e todo mundo ficou esquisito.
  > Esquisito como?
    broto/triste: Como quando você pergunta da vovó.
  broto/feliz: Você é grande, seu braço alcança! Vai lá ver?
  > Vou subir.
    broto/riso: São noventa e cinco de altura! Se cair, grita, que a gente gosta de saber!
    * aceita:y3_folha
  > Tenho medo de altura.
    broto/neutro: Eu também. Fica quieto, que passa. Ou não passa, mas a vista é boa.
`);
D('y3_topo', `
  narrador: É a folha mais alta. Todas as outras têm um nome correndo pelas nervuras. Nesta, as nervuras param no meio, como uma frase interrompida.
  narrador: Você encosta o dedo. Ela é a única folha da Árvore que está quente.
  pip/triste: Ela continua segurando o lugar dele.
`);
D('y3_thaliel', `
  anciao_thaliel/triste: A Árvore só dá folha a quem nasce aqui. Uma vez, ela abriu uma exceção. Sem pedir a ninguém.
  jogador: Por que não a cortaram?
  anciao_thaliel/triste: Tentamos. No dia do pacto. A tesoura quebrou. Então apagamos o que estava escrito e combinamos não olhar para cima.
  > E o que eu digo ao Broto?
    anciao_thaliel/neutro: A verdade, se conseguir. Eu nunca consegui. Ele tem cento e doze anos, já pode saber que adultos fazem coisas feias.
`);
D('y3_fim', `
  broto/surpreso: E aí? De quem é?
  > De um rapaz que ajudou todo mundo e que esqueceram de propósito.
    broto/triste: De propósito? Dá para esquecer de propósito?
    jogador: Dá muito trabalho.
    broto/determinado: Então eu vou LEMBRAR de propósito. Todo dia eu subo lá e digo "oi, moço".
    * flag:broto_sabe
  > De alguém que ainda não chegou.
    broto/feliz: Tipo um convite? Que legal! Então vou deixar limpinha para quando ele vier.
    * flag:broto_espera
  broto/feliz: Toma, minhas botas de escalar. Não cabem mais. Cresci dois dedos este século!
`);
// ----- Nívea -----
D('n1_la', `
  dagna/neutro: Quarenta e um cobertores, sessenta crianças. Já matei iéti com menos dor de cabeça do que esta conta.
  dagna: Preciso de lã de nuvem. Nuvelha solta quando se assusta. Não machuca. Só diz "bu".
  > "Bu"?
    dagna/riso: Com vontade. Elas têm orgulho.
  > E quem costura?
    dagna/neutro: Uma pessoa. Que não sou eu. Próxima pergunta.
  dagna/neutro: Então? O vento já está escolhendo por onde entra.
  > Deixa comigo.
    dagna/feliz: Oito novelos. E olha onde pisa, que nuvelha assustada também solta outras coisas.
    * aceita:n1_la
  > Agora não.
    dagna/neutro: O inverno também não perguntou se dava.
`);
D('n1_volta', `
  dagna/feliz: Lã de primeira! Você disse "bu" bonito.
  dagna/neutro: Eu costuro. Ninguém sabe. Se contar, eu nego e te jogo no lago. Com carinho.
  dagna: Estes dois já estão prontos. Leva para as crianças da praça? De mim elas saem correndo. Acham que eu mordo.
  > E você morde?
    dagna/riso: Só iéti.
`);
D('n1_crianca', `
  jogador: Um cobertor. Presente da Dagna.
  @/surpreso: Da Dagna do ARPÃO?
  @/riso: Tem um peixinho bordado! ...Ela bordou um PEIXINHO!
  @/feliz: Diz pra ela que eu não tenho mais medo. Só um pouco. Do arpão, não dela.
`);
D('n2_estrela', `
  frida/surpreso: Nove mil e quatro estrelas catalogadas, e UMA está me provocando!
  frida/neutro: Ela não pisca. Ela acende em fila. Primeiro um quadradinho, depois outro, depois outro. Como... janelas andando.
  > Janelas em fila? Luz branca?
    frida/surpreso: BRANCA! Como você sabe? Senta. Não, levanta. Olha você! De noite! Hoje!
    * aceita:n2_estrela
  > Deve ser sujeira na lente.
    frida/bravo: Eu lambi essa lente PESSOALMENTE!
    frida/neutro: Limpei. Eu limpei. Olha de noite, por favor?
    * aceita:n2_estrela
`);
D('n2_luneta', `
  narrador: Você encosta o olho. Entre duas estrelas, muito longe, uma fileira de janelas acesas atravessa o escuro.
  jogador/surpreso: É um trem.
  narrador: Numa das janelas há alguém com a testa no vidro. O trem não faz barulho. Desse tamanho, cabe na sua unha.
  narrador: Uma faísca se solta do último vagão e cai, devagar, para o lado de cá.
  pip/surpreso: Caiu um pedaço! Um pedaço do SEU céu caiu no NOSSO!
`);
D('n2_queda', `
  narrador: No meio do círculo de pedras há um buraco fumegante, e, dentro dele, uma plaquinha de metal com três parafusos.
  narrador: "CAPACIDADE: 42 SENTADOS, 198 EM PÉ."
  jogador/riso: Cento e noventa e oito é mentira. Cabe muito mais. Eu já contei.
`);
D('n2_fim', `
  frida/surpreso: É escrita? É escrita de ESTRELA? O que diz?
  > "Quarenta e dois sentados."
    frida/surpreso: Uma estrela com... cadeiras.
  > É uma longa história. Diz que cabe todo mundo.
    frida/triste: Que coisa bonita para se escrever numa estrela.
  frida/feliz: Então não é uma estrela! É gente passando! Tem GENTE passando lá em cima, toda noite, e eu dando tchau sem saber!
  frida/neutro: Vou pôr no catálogo. Nove mil e cinco: "Eles também devem estar olhando".
`);
D('n3_cancao', `
  asgerd/triste: É quieta porque a gente se acostumou. Antes tinha música até na sopa.
  asgerd/neutro: Agora choveu. O dragão se foi. Mas ninguém canta. Ficou feio ser o primeiro.
  jogador: Que música era?
  asgerd/triste: A do príncipe. De ninar. Cada um guardou um pedaço, para não ficar com ela inteira no peito. O meu é o fim: "...dorme, que a neve também dorme".
  asgerd/determinado: Junta os outros? O Torv tem o começo. A Irmã Lis tem o meio. E o rei... o rei tem o silêncio.
  > Eu junto.
    asgerd/feliz: Então anda de boca fechada, que o frio rouba letra.
    * aceita:n3_cancao
  > Não sei se devo mexer nisso.
    asgerd/neutro: Ninguém sabe. Por isso faz sete anos.
`);
D('n3_torv', `
  torv/neutro: Cantar? Assusta o peixe.
  torv/triste: ...O menino vinha aqui. Sentava no gelo e cantava para dentro do buraco. Dizia que os peixes dormiam melhor.
  torv/triste: "Vento, tira o sapato, que a casa já dormiu." É assim que começa. Faz sete anos que eu não digo isso alto.
  torv/surpreso: Olha a linha! OLHA A LINHA! ...Mordeu. Sete anos sem um peixe deste tamanho.
`);
D('n3_lis', `
  lis/triste: Eu ensinei o meio a ele. "Lua, apaga a vela, que o rei já sorriu." Ele trocava "rei" por "pai".
  lis/neutro: Canto para a cerejeira, às escondidas. Ela floresce fora de época. Eu digo a todos que é o adubo.
  > É por isso que ela acha que é primavera.
    lis/feliz: É. Alguém precisava achar.
`);
D('n3_ivarr', `
  jogador: Majestade. Eu trouxe uma coisa, e é uma coisa barulhenta.
  rei_ivarr/surpreso: SE FOR OUTRO URSO, PODE... O que é?
  > (Cantar.)
    narrador: "Vento, tira o sapato, que a casa já dormiu. Lua, apaga a vela, que o pai já sorriu."
  > (Só dizer as palavras, baixinho.)
    narrador: "Vento, tira o sapato, que a casa já dormiu. Lua, apaga a vela, que o pai já sorriu."
  narrador: O palácio inteiro fica quieto. E então, muito baixo, desafinado, com uma voz enferrujada de sete anos:
  rei_ivarr/triste: "...Dorme, que a neve também dorme."
  rei_ivarr/triste: Não era para acordar o dragão. Ele cantava para o dragão DORMIR. Meu menino estava com pena dele. Por causa do frio.
  narrador: Em algum lugar, na cozinha, alguém começa a assobiar. Ninguém manda parar.
`);
// ----- Brasaforja -----
D('f1_turno', `
  dita/bravo: Parou porque o terceiro turno dormiu em pé. Em cima da caldeira. EM PÉ, EM CIMA, DA CALDEIRA.
  dita/neutro: Três pedidos: dormir seis horas, pão no meio do turno e um banco. Um banco! Sabe há quanto tempo a gente pede um banco?
  > Quanto tempo?
    dita/triste: O papel do primeiro pedido virou parede. Rebocaram por cima.
  dita/determinado: Eu falo com a Octávia e a gente grita. Fomos aprendizes juntas, sabemos onde dói. Fala você.
  > Eu levo a pauta.
    dita/feliz: Se ela disser "é complicado", conta até oito em voz alta. Ela odeia.
    * aceita:f1_turno
  > Não quero me meter.
    dita/neutro: Ninguém quer. É assim que um banco demora vinte anos.
`);
D('f1_octavia', `
  mestra_octavia/neutro: Seis horas de sono, pão e um banco. É complicado.
  jogador: Um. Dois. Três. Quatro...
  mestra_octavia/bravo: Foi a Dita que mandou fazer isso!
  > Cinco. Seis.
    mestra_octavia/triste: ...Está bem! Para!
  > Ela só quer um banco.
    mestra_octavia/triste: Eu sei. Fui eu que escrevi o primeiro pedido. Aos dezesseis. Depois virei presidente e rebocaram a parede.
  mestra_octavia/determinado: Contraproposta. O sono e o pão, agora. O banco... diz a ela que eu mesma faço o banco.
`);
D('f1_proposta', `
  dita/surpreso: ELA vai fazer o banco? Octávia não solda desde a posse!
  dita/neutro: E em troca?
  jogador: Que a forja sete volte hoje.
  > Eu acho que ela está sendo sincera.
    dita/triste: Está. É o que me irrita. Era mais fácil quando ela só era a presidente.
    * flag:f1_paz
  > Peça mais. Vocês têm força.
    dita/riso: Gostei. Põe aí: folga na sexta. Se ela cuspir o café, a gente recua para "folga na sexta à tarde".
    * flag:f1_folga
  dita/determinado: Leva. E diz que o banco tem que caber duas.
`);
D('f1_acordo', `
  [flag:f1_folga] jogador: Dita aceita. Com folga na sexta.
  [flag:f1_folga] mestra_octavia/surpreso: (Ela cospe o café.) ...À TARDE. Na sexta à TARDE!
  [flag:f1_paz] jogador: Dita aceita. Disse que você é sincera e que isso é irritante.
  jogador: E o banco tem que caber duas.
  mestra_octavia/triste: ...Ela disse isso?
  narrador: No canto da oficina há um banco. Solda torta, madeira boa. Já cabem duas.
  mestra_octavia/feliz: Fiz ontem à noite. Eu ia dizer sim de qualquer jeito. Mas ninguém pode saber, senão pedem uma mesa.
`);
D('f2_relogio', `
  quilate/feliz: Parado? Não! PONTUAL! Ele acerta duas vezes por dia, o que é mais do que o ministério.
  quilate/neutro: Só que eu lubrifiquei, limpei, troquei a mola. Está perfeito. Ele não anda porque não quer.
  > Relógio não tem querer.
    quilate/surpreso: Diga isso baixo! Ele está ouvindo!
  quilate/determinado: Quero abrir a caixa de dentro. Preciso de quatro engrenagens que girem ao contrário. Autômato enguiçado tem.
  > Eu consigo as engrenagens.
    quilate/riso: Ótimo! Encontre-me às oito! Qualquer hora serve!
    * aceita:f2_relogio
  > Mais tarde.
    quilate/neutro: Aqui não existe "mais tarde". Mas eu espero.
`);
D('f2_mecanismo', `
  narrador: As quatro engrenagens entram, giram para trás e a caixa se abre. Não há defeito nenhum. Há um pedaço de madeira calçando o ponteiro.
  narrador: Alguém entalhou na madeira: "Às oito a cidade inteira para e vai jantar junto. Então deixa em oito."
  jogador/riso: Ele prendeu o relógio na hora da janta.
  pip/triste: É o tipo de coisa que você faz quando não tem com quem jantar.
`);
D('f2_fim', `
  quilate/surpreso: Um calço?! Trezentos anos de teses, e era um CALÇO?
  jogador: Era para a cidade jantar junto.
  quilate/triste: ...Minha mulher sempre me esperava às oito. Eu dizia: "o relógio não anda, meu bem, ainda dá tempo". Ela ria. Eu ficava trabalhando.
  > Tire o calço, professor.
    quilate/neutro: Tirar? Agora? ...Não. Vou deixar mais um pouco. Mas hoje eu fecho a oficina.
  > Deixe como está.
    quilate/feliz: Sim. Está certíssimo. É o único relógio do mundo que sabe a que veio.
  quilate/feliz: Leve isto, é de quando eu fazia armaduras. Vou comprar flores. Sabe que horas são? Oito! Perfeito! Ainda dá tempo!
`);
D('f3_bilhete', `
  zeca/feliz: Para Nenhures, senhor{|a}! Linha Sul! Inauguração em breve! Desde o meu avô!
  zeca/neutro: Dezoito anos vendendo. As pessoas compram, sabe? Guardam na carteira. Dá coragem ter uma passagem.
  zeca/surpreso: Mas ontem alguém devolveu uma. Olha. PICOTADA. Quer dizer que o trem passou! E eu estava almoçando!
  > Posso procurar os trilhos.
    zeca/feliz: No fundo da garganta tem um trecho antigo. Leva a passagem. Vai que ele passa de novo!
    * aceita:f3_bilhete
  > Alguém está brincando com você.
    zeca/triste: Pode ser. Mas brincou com picotador oficial.
`);
D('f3_tunel', `
  narrador: O trilho velho entra na rocha e some. Não há túnel: há pedra lisa. No chão, uma poça. Está chovendo dentro da poça.
  narrador: Ao lado, uma moeda que não é áureo. Vinte e cinco centavos.
  jogador/triste: Ele desceu aqui. Ele veio ver se o trilho que ele desenhou já chegava em casa.
`);
D('f3_fim', `
  zeca/surpreso: E então? Passou? Era azul? Tinha buzina?
  > Passa, sim. Só que de noite e muito rápido.
    zeca/feliz: EU SABIA! Eu sabia! Vou pôr no quadro! "Atrasado" é MUITO melhor que "inexistente"!
  > Não tem túnel, Zeca. O trilho acaba na pedra.
    zeca/triste: ...É. Eu sei. Eu desci lá uma vez, no primeiro ano.
    zeca/neutro: Mas aí uma senhora comprou uma passagem e saiu sorrindo. E eu pensei: bom, é isso que eu vendo, então.
  zeca/feliz: Toma esta. Por conta da casa. Válida em qualquer linha, só não garanto o horário.
`);
// ----- Miragem -----
D('g1_preco', `
  samira/riso: Vinte? Eu disse vinte? Para você, dezenove e meu desgosto eterno.
  samira/neutro: Você ia pagar, não ia? Eu vi a mão indo para o bolso. Que tristeza. Senta. Aula de graça.
  samira: Regra um: quem fala primeiro perde. Regra dois: todo mundo tem um preço que não é em moeda. Descobre qual é.
  > Isso é um golpe?
    samira/riso: É! Mas é um golpe EDUCATIVO!
  samira/determinado: Leva este açafrão ao Farid. Vale dez. Volta com quarenta. Aceita?
  > Aceito o desafio.
    samira/feliz: E não sorria! Você sorri como quem dá desconto!
    * aceita:g1_preco
  > Prefiro pagar os vinte.
    samira/triste: Ai. Doeu em mim.
`);
D('g1_farid', `
  farid/riso: Açafrão da Samira! Quanto?
  > Quarenta.
    farid/surpreso: Quarenta?! Por esse preço ele remava o barco!
  > (Ficar em silêncio.)
    farid/neutro: ...Vinte? ...Vinte e cinco? Por que você está me olhando assim? TRINTA!
    * flag:mudo
  > Quanto você acha que vale?
    farid/neutro: Oito. Eu acho que vale oito. Você é nov{o|a} nisso, né?
  jogador: Ela disse que você cozinha às sextas.
  farid/triste: ...Ela lembra disso? Eu fazia arroz de açafrão para ela. Antes de a gente brigar por causa de um camelo.
  > Quarenta, e ela vem jantar na sexta.
    farid/surpreso: Ela disse que vem?
    jogador: Eu estou negociando.
    farid/feliz: CINQUENTA! E leva o arroz!
    * moedas:50, flag:jantar
  > Trinta e a gente esquece o camelo.
    farid/feliz: Fechado! O camelo nem era meu!
    * moedas:30
`);
D('g1_fim', `
  samira/neutro: E? Quanto?
  [flag:jantar] jogador: Cinquenta. E você janta com ele na sexta.
  [flag:jantar] samira/surpreso: Você me VENDEU?!
  [flag:jantar] samira/riso: Você me vendeu por DEZ a mais que o açafrão! Que orgulho! Que ódio! Que orgulho!
  [!flag:jantar] jogador: Trinta. E ele perdoou o camelo.
  [!flag:jantar] samira/triste: Ele falou do camelo? ...O camelo era meu. Ele tinha razão.
  samira/neutro: Regra três, que eu não conto a ninguém: às vezes a gente cobra caro só para a pessoa ficar mais um pouco.
  samira/feliz: As moedas são suas. A aula está paga. Vai, vai, você está espantando os trouxas.
`);
D('g2_livro', `
  idris/neutro: Há um. "História Breve do Véu", segundo andar, estante do fundo. Copiei-o à mão, sei cada vírgula.
  idris/triste: Toda manhã, uma palavra mudou. Sempre a mesma, na página doze. "O jovem Karim." "O jovem Tomé." "O jovem Aiko."
  jogador: Ele está tentando achar o nome certo.
  idris/surpreso: ...Eu pensei que ele estivesse mentindo. Que feio, da minha parte.
  > Quero ler esse livro.
    idris/feliz: Leia com a mão na página. Ele fica menos nervoso.
    * aceita:g2_livro
  > Livros assim me dão calafrios.
    idris/neutro: No deserto isso é um elogio.
`);
D('g2_lido', `
  narrador: Página doze. "E foi então que o jovem Rodolfo..." A tinta de "Rodolfo" ainda está fresca.
  narrador: Você apoia a mão no papel. Embaixo dos seus dedos a palavra se mexe, some e volta: "o jovem Rogério". "O jovem Ronaldo".
  pip/surpreso: Ele está ficando mais perto! Mais perto de quê, eu não sei. Mas está!
`);
D('g2_quintino', `
  quintino/surpreso: O exemplar gêmeo? Fica trancado. Por quê?
  narrador: Ele abre na página doze. A palavra está em branco. A tinta treme em volta do buraco, como quem quase se lembra.
  quintino/triste: Eles foram escritos na mesma noite, com a mesma pena. O de Safira chuta. O meu desistiu.
  > Ponha os dois juntos.
    quintino/feliz: Dois livros conversando. É tão pouco científico. Leve. Assino eu a retirada. Devolução: "quando ele lembrar".
  > Qual dos dois está certo?
    quintino/neutro: Os dois. Um tem esperança, o outro tem vergonha. História se faz com ambos. Leve.
`);
D('g2_fim', `
  narrador: Idris põe os dois volumes lado a lado. As páginas viram sozinhas até a doze e param.
  narrador: Uma letra aparece no espaço em branco. Depois treme, e some.
  idris/triste: Você viu? Ele quase conseguiu.
  [selos:3] jogador: Ele só precisa do resto das letras. Eu estou juntando.
  [!selos:3] jogador: Ele só precisa de mais tempo.
  idris/feliz: Vou deixá-los na mesma estante, então. Encostados. Livro sozinho empena.
  idris: Leve este grimório. Também fala sozinho, mas é de conversa mais prática.
`);
D('g3_poco', `
  farid/neutro: Moeda cai para baixo, certo? Certo. Ontem uma caiu para CIMA. Bateu no meu turbante.
  farid/determinado: Tem uma câmara lá no fundo, do tempo das secas. Eu iria. Mas alguém precisa vigiar o barco. No oásis. Deitado.
  > O que as pessoas desejam aqui?
    farid/triste: Chuva. Filho. Dinheiro. Perdão. Quase sempre nessa ordem, conforme a idade.
  > Dizem que esse poço escuta.
    farid/surpreso: Escuta! E é fofoqueiro! Desejei um barco novo e no dia seguinte a cidade inteira sabia!
  farid/neutro: Então? Alguém corajoso desce, alguém bonito vigia. Eu já sou o bonito.
  > Eu desço.
    farid/riso: Pula a borda e segura na escada! Se o poço falar com você, não aceite o primeiro preço!
    * aceita:g3_poco
  > Hoje não.
    farid/neutro: Sábio. Covarde, mas sábio. Combinam.
`);
D('g3_fundo', `
  narrador: O fundo do poço é um tapete de moedas. Cada uma tem um risco de unha e uma palavra. "Chuva." "Volta." "Desculpa." "Chuva."
  narrador: Uma delas está quente e pula na sua mão. É pequena, de ouro, das que só o palácio cunhava. A letra é de criança.
  narrador: "Quero que alguém me dê alguma coisa sem cobrar. Assinado: Zahira, sete anos."
  pip/triste: ...Ah.
`);
D('g3_zahira', `
  jogador: Acho que isto é seu.
  sultana_zahira/neutro: Uma moeda antiga. Dou cem por ela.
  jogador: Não estou vendendo.
  sultana_zahira/surpreso: Duzentos. Trezentos e um cavalo.
  > É um presente.
    sultana_zahira/surpreso: ...
    sultana_zahira/triste: Que truque baixo. Que truque horrível. Realizar um desejo desses, a esta altura.
  > Tem um recado de criança nela.
    sultana_zahira/triste: ...Ela ainda está esperando, sabe? Aqui dentro. De braços cruzados.
  narrador: Ela fecha a mão em volta da moeda e, pela primeira vez desde que você a conhece, não diz um número.
`);
D('g3_fim', `
  farid/surpreso: A sultana acabou de passar aqui. Comprou um figo. E pagou com um SORRISO. Eu quase chamei a guarda!
  jogador: Era um desejo antigo.
  farid/triste: Lá no fundo tem um meu, também. Do meu irmão, o contador. "Que o Farid não afunde." Achei quando era menino.
  farid/riso: Funcionou até hoje, não funcionou? Toma isto. Estava na faluca desde que ela era um navio!
`);
// ----- Zéfira -----
D('z1_farol', `
  jonas/neutro: Ilumina um pedaço de nada. Noroeste, dois palmos acima da lua menor. Meu pai apontou para lá, o pai dele também.
  > E por quê?
    jonas/neutro: O livro de ordens diz: "Manter aceso para quem vem do lado de fora. Ele vem a pé, vai estar cansado".
    jonas/triste: Trezentos anos. Nunca veio ninguém. Nunca apagamos.
  jonas/determinado: Só que o óleo acabou. Óleo de farol é geleia de gosma, e se você contar isso a alguém, eu nego.
  > Trago a geleia.
    jonas/feliz: Oito. E não come no caminho. Dá soluço azul.
    * aceita:z1_farol
  > Uma noite sem luz não faz mal.
    jonas/triste: Imagina se for logo essa a noite.
`);
D('z1_oleo', `
  jonas/feliz: Olha a cor! Isso queima até quarta-feira!
  jonas/triste: O problema são os degraus. São duzentos e doze. Eu contava em voz alta com o meu pai. Agora paro no noventa e finjo que é a vista.
  jonas/neutro: Sobe por mim? A alavanca é a da esquerda. Quando acender, olha para onde ela aponta. Só olha.
`);
D('z1_topo', `
  narrador: A luz pega de uma vez. O feixe corta as nuvens e vai pousar num pedaço de céu onde não há nada.
  narrador: Você fica olhando. Por um segundo, no fim da luz, há uma silhueta pequena, de guarda-chuva, com a mão sobre os olhos.
  pip/surpreso: Ele viu! Ele VIU a luz!
`);
D('z1_fim', `
  jonas/neutro: Acendeu? Acendeu. Eu vi daqui o reflexo na barba.
  > Tinha alguém lá, seu Jonas.
    jonas/surpreso: ...Tinha?
    jogador: Longe. Ele pôs a mão assim, sobre os olhos.
    jonas/triste: Trezentos anos, menin{o|a}. Meu pai. O pai dele. Todos os degraus. Tinha alguém.
  > Continue acendendo. Vale a pena.
    jonas/feliz: Isso não se pergunta a faroleiro. Mas é bom ouvir.
  jonas/feliz: Leva isto. Cristal de lente. Quebrou, mas ainda sabe para onde olhar.
`);
D('z2_pipa', `
  nilo/triste: Caiu. Era a melhor. Tinha rabo de três metros e uma carta.
  > Carta para quem?
    nilo/neutro: Pro meu pai. Ele foi atrás de uma baleia. O endereço é "Papai, onde a baleia levar".
    nilo/triste: O vento devolveu. O vento nunca devolve.
  nilo/feliz: Você desce pela Coluna? Ela caiu lá embaixo, perto da pedra que brilha! Eu não posso, minha mãe amarrou a minha cintura!
  > Eu busco.
    nilo/riso: Se rasgou, não tem problema! Eu tenho cola! Feita de cola!
    * aceita:z2_pipa
  > Vou ver depois.
    nilo/neutro: Tá. Ela não vai a lugar nenhum. Esse é o problema dela.
`);
D('z2_achou', `
  narrador: A pipa está enganchada na pedra de viagem, rasgada ao meio. A carta continua amarrada, com três nós de marinheiro.
  narrador: "Papai: hoje perdi um dente. A mãe disse que você voltou, mas com outra cara, e que é o capitão novo do porto. Não é. Volta. Nilo."
  pip/triste: Eu não devia ter lido. Eu li. Eu não devia ter lido.
`);
D('z2_alba', `
  capita_alba/triste: O Tomás. É. Bom piloto. Entrou na tempestade para tirar três dos meus de lá. Tirou os três.
  capita_alba: Eu devia ter contado ao menino. Contei para a mãe. Aí disse a mim mesma: "amanhã eu falo com ele".
  jogador: "Amanhã" é uma palavra perigosa por aqui.
  capita_alba/surpreso: ...É. Você tem razão. É a palavra deles. Não vai ser a minha.
  capita_alba/determinado: Leva a pipa. Diz que a capitã passa lá esta noite, com o quepe do pai dele, e conta a história inteira. Até a parte ruim.
`);
D('z2_fim', `
  nilo/feliz: Você achou! Ela ficou com cicatriz! Que LEGAL!
  nilo/neutro: A carta voltou. Então ele não recebeu.
  jogador: A capitã Alba vem falar com você hoje à noite. Sobre o seu pai. A história inteira.
  nilo/triste: ...A história inteira tem um fim ruim, né? Todo mundo faz essa voz.
  > Tem. Mas tem uma parte muito corajosa antes.
    nilo/triste: Então eu quero ouvir a parte corajosa duas vezes.
  > Eu fico com você enquanto ela conta.
    nilo/triste: Tá. Pode segurar a linha da pipa? É mais fácil ouvir coisa triste segurando alguma coisa.
  nilo/feliz: Pega. É a bota de vento dele. Você vai mais longe que eu. Por enquanto.
`);
D('z3_baleia', `
  iara/neutro: Sempre a mesma. Eu tenho sessenta anos de anotações e falta a última nota. Elas param antes do fim.
  iara/triste: Como se esperassem que alguém completasse.
  > Eu ouvi o começo. Era um nome.
    iara/surpreso: Um nome! Claro. Eu procurava uma nota, e era uma pessoa.
  iara/determinado: Toque o sino e deixe uma delas chegar perto. Bem perto. Se souber o fim, ela vai saber que você sabe.
  > Vou chamar.
    iara/feliz: Não tenha medo do tamanho. Elas têm mais medo de pisar na gente.
    * aceita:z3_baleia
  > Deixe-me criar coragem.
    iara/neutro: Crie. Coragem também canta devagar.
`);
D('z3_sino', `
  narrador: Uma vez. Duas. Três. O silêncio do sino vai longe, e desta vez alguma coisa vira na direção dele.
  pip/surpreso: Aquela nuvem tem OLHO. Aquela nuvem está vindo. Oi, nuvem! Oi! Eu sou pequeno e não tenho gosto!
`);
D('z3_fim', `
  iara/surpreso: Eu vi! Ela passou a um braço da borda! O que você fez?
  jogador: Assobiei as três notas. E depois disse o resto do nome, baixinho.
  iara/triste: E ela?
  jogador: Fechou o olho. E cantou inteira. Até o fim.
  iara/feliz: Sessenta anos... Espera, não me diga! Não me diga o nome. Deixa que ela mesma me conte. Eu tenho tempo.
  iara: Leve este arco. Foi feito com barba de baleia, das que elas deixam cair de propósito, de presente. Acho que este era seu.
`);

// ================= 3. COMPANHEIROS =================
// ----- Lyra -----
D('c_lyra2', `
  lyra/neutro: Eu olho? Não olho. Tá, eu olho.
  lyra/triste: Um pastor viu um escudo com um nome dentro. Num castelo caído. O nome é "Caled".
  lyra/triste: Três anos que eu treino para ir buscar meu irmão. Agora sei onde procurar e as minhas pernas não querem.
  > A gente vai junto.
    lyra/determinado: ...Tá. Tá! Se eu parar no meio, me empurra. Se eu chorar, finge que é chuva.
    * aceita:c_lyra2
  > Não precisa ser hoje.
    lyra/feliz: Obrigada por não dizer "seja forte". Todo mundo diz "seja forte".
`);
D('c_lyra2_escudo', `
  narrador: Um escudo de Solária, amassado no meio. Do lado de dentro, a canivete: "CALED". Embaixo, em letra menor: "se achar, devolva à Lyra".
  narrador: Preso na alça, um papel: "Lili, o escudo é pesado demais para correr, e eu preciso correr. Tem gente presa na ponte. Volto já. Come direito."
  pip/triste: Ele largou o escudo para ir mais rápido buscar os outros.
`);
D('c_lyra2_fim', `
  jogador: Lyra. É o escudo dele. Tem um bilhete.
  lyra/triste: ...
  lyra/triste: "Come direito." Que idiota. Que idiota. Ele foi salvar gente e me mandou COMER.
  > Ele salvou. Os três que voltaram estavam naquela ponte.
    lyra/surpreso: O velho Tomé, a Dalva e o recruta. Eu achei que eles tinham fugido. Eu passei três anos sem cumprimentar a Dalva!
  > (Ficar ao lado dela, em silêncio.)
    lyra/triste: ...Obrigada. Não finge que é chuva, não. Hoje pode ser choro.
  lyra/determinado: Vou usar. Ele range, é feio e é pesado. Vou usar todo dia. E não vou largar.
  lyra/riso: ...Tá. Só se for para correr mais rápido buscar alguém.
`);
D('c_lyra3', `
  lyra/surpreso: Nada! Por quê? Quem disse? Foi o vidro que falou?
  lyra/triste: ...A vitrine da Zulmira. Eu estava mostrando a estocada para o Gil. A estocada foi ótima.
  > Você pediu desculpas?
    lyra/triste: Eu pulei a janela e fugi. Pela janela que eu quebrei. Pelo menos foi prático.
  > Uma cavaleira assume o que faz.
    lyra/triste: Uma cavaleira tem vergonha igual a todo mundo, só que de armadura.
  lyra/determinado: Fala com ela por mim? Só para ver se ela está segurando uma colher de pau.
  > Eu falo.
    lyra/feliz: Se estiver, corre em zigue-zague!
    * aceita:c_lyra3
  > Vai você.
    lyra/triste: Justo. Injusto! Mas justo.
`);
D('c_lyra3_zulmira', `
  jogador: A Lyra mandou desculpas pela vitrine.
  zulmira/riso: Aquela vitrine estava rachada desde que o irmão dela aprendeu a chutar bola, meu bem.
  zulmira/triste: Menina tonta. Eu ia chamar para lanchar e ela saiu voando pela janela.
  zulmira/neutro: Faz assim: compra uma torta de frutas e come com ela. Diz que é o castigo. Tem que comer até o fim.
`);
D('c_lyra3_fim', `
  jogador: A Zulmira te condenou a uma torta de frutas.
  lyra/surpreso: Inteira?!
  jogador: Até o fim. Eu vim fiscalizar.
  lyra/riso: Que mulher terrível. Me passa a colher.
  narrador: Vocês comem sentados na escada, sem prato. Ela tem geleia no nariz e está contando alguma coisa sem parar. Você não avisa da geleia.
  lyra/feliz: Quando você for embora... você vai embora, né? Tudo bem. Eu só queria ter um dia normal com você guardado. Este serve.
`);
D('lyra_porque', `
  lyra/riso: Eu queria ser padeira! Queimei a padaria. A outra padaria.
  lyra/neutro: Aí o Caled disse que escudeira é quem fica na frente das pessoas. Só isso. Não precisa ser boa. Precisa ficar.
  lyra/determinado: Ficar eu sei!
`);
D('lyra_irmao', `
  lyra/feliz: Ele era o contrário de mim. Não derrubava nada. Uma vez ele derrubou um copo de propósito, para eu não me sentir sozinha.
  [feita:c_lyra2] lyra/triste: Agora, quando eu tropeço, eu penso: "foi para você não se sentir sozinho, seu bobo".
  [!feita:c_lyra2] lyra/triste: Foi para Umbral com doze. Voltaram três. Nenhum me olhou no olho.
`);
D('lyra_nerine', `
  lyra/neutro: Eu acendi vela para ela a vida toda. Pedi meu irmão de volta umas mil vezes.
  lyra/triste: Aí eu a vi e ela parecia... cansada. Como alguém que recebe mil cartas e não tem uma resposta boa para nenhuma.
  lyra/determinado: Continuo acendendo. Mas agora pergunto se ELA está bem.
`);
// ----- Kaede -----
D('c_kaede1', `
  kaede/neutro: São palitos. De dango. Quarenta e três.
  kaede/neutro: Ela não deixa eu sair enquanto não pagar. Eu não tenho dinheiro enquanto não sair. Aqui o tempo passa. O dango é bom.
  > Você é uma ronin?
    kaede/neutro: Eu era guarda de alguém. Agora guardo palitos.
  > Quarenta e três?!
    kaede/bravo: Eram pequenos.
  kaede/neutro: Você tem cara de quem se mete. Fale com a Dona Okiku. Eu espero. Tenho prática.
  > Está bem, eu falo.
    kaede/feliz: Hm. Se ela oferecer chá, aceite. Se oferecer conta, corra.
    * aceita:c_kaede1
  > Boa sorte com a conta.
    kaede/neutro: Sorte não aceita como pagamento. Já tentei.
`);
D('c_kaede1_okiku', `
  okiku/riso: A conta da menina Kaede? São quarenta e três dangos, quatro bules e um guarda-chuva que ela usou para acertar um ladrão.
  okiku/neutro: Dinheiro eu não quero dela. Ela espanta os bichos à noite e acha que eu não vejo. Só que anda comendo e não dormindo.
  > Então por que cobra?
    okiku/triste: Porque, se eu perdoar a dívida, ela vai embora. E para onde vai alguém que não deve nada a ninguém?
  > Eu pago por ela.
    okiku/neutro: Guarde a bolsa. Não é esse tipo de conta.
  okiku/determinado: Há lobos na estrada do sul. Esta noite, espante você, para ela descansar. Aí eu risco a conta e digo que ela tem com quem ir.
`);
D('c_kaede1_fim', `
  jogador: Conta paga. A Dona Okiku pediu para você dormir mais.
  kaede/surpreso: ...Ela sabia dos lobos.
  jogador: Ela disse que ouve quando você sai. E deixa a porta destrancada.
  kaede/triste: Hm. Por isso a porta nunca range.
  narrador: Ela alinha os quarenta e três palitos na mesa, faz uma reverência para eles e pega o arco.
  kaede/neutro: Você precisa de alguém que acerte de longe. Eu preciso de alguém que cozinhe. Você cozinha?
  > Miojo.
    kaede/surpreso: Não sei o que é. Já gostei.
  > Mal.
    kaede/neutro: Honest{o|a}. Dá para treinar.
  * entra:kaede, laco:kaede*10
  kaede/feliz: Andando. Tem uma barraca de peixe a duas horas daqui. Por acaso. Fica no caminho de tudo.
`);
D('c_kaede2', `
  kaede/neutro: Conhecemos.
  narrador: Ela mastiga por muito tempo.
  kaede/triste: Eu era a guarda dele. Um homem subiu no muro com uma faca. Eu tinha a flecha, o vento e um segundo.
  kaede/triste: Era um menino. Faminto. Atrás de arroz. Não soltei. Ele correu e feriu o Ren no braço. Eu larguei o posto na mesma noite.
  > Você salvou o menino.
    kaede/neutro: E quase matei meu senhor. As duas coisas cabem na mesma noite. Não cabem em mim.
  > O daimyo ficou com raiva?
    kaede/triste: Não sei. Não fiquei para ouvir.
  kaede/neutro: Você que pergunta tudo. Pergunte a ele. Eu fico aqui. Mastigando.
  > Eu pergunto.
    kaede/neutro: ...Hm.
    * aceita:c_kaede2
  > Isso é entre vocês.
    kaede/neutro: Verdade. Irritante, mas verdade.
`);
D('c_kaede2_ren', `
  jogador: Uma arqueira não soltou uma flecha.
  daimyo_ren/surpreso: Kaede. Ela está viva? Ela está... comendo?
  jogador: O tempo todo.
  daimyo_ren/riso: Graças aos céus. É ela mesma.
  daimyo_ren/triste: O menino se chama Shiro. Hoje cuida do meu jardim. Faz crisântemos horríveis. Esta cicatriz foi a melhor coisa que me aconteceu.
  daimyo_ren/neutro: Mandei cravar a flecha dela no Portão do Oni, para que todo mundo visse uma flecha que não matou ninguém. Leve-a. Já serviu.
`);
D('c_kaede2_portao', `
  narrador: Uma flecha simples, cravada no alto do portão, com uma fita desbotada. Na fita, a letra torta do daimyo:
  narrador: "Um segundo só. A flecha pensou melhor. Flor no meu jardim."
  pip/surpreso: Cinco, sete, cinco! Ele ACERTOU um!
`);
D('c_kaede2_fim', `
  jogador: Do alto do Portão do Oni. Com um poema.
  kaede/surpreso: ...Ele acertou a conta das sílabas.
  jogador: O menino se chama Shiro. É jardineiro. Os crisântemos são horríveis.
  kaede/triste: Horríveis.
  narrador: Ela vira o rosto para o lado do vento. Leva um tempo. Quando volta, está mastigando, mas não tem nada na boca.
  kaede/neutro: Vou guardar esta. As outras eu solto. Esta não.
  kaede/feliz: Você. Hoje eu pago o jantar. Não se acostume.
`);
D('kaede_senhor', `
  [feita:c_kaede2] kaede/feliz: Um homem que faz poemas ruins e jardineiros. Escrevi para ele. Três palavras. "Estou comendo bem."
  [!feita:c_kaede2] kaede/neutro: Alguém que falava demais. Eu gostava. Aí parei de ouvir. Fim.
`);
D('kaede_comida', `
  kaede/determinado: Primeiro: dango da Okiku. Segundo: broa de Alvorada, a de ontem, tostada. Terceiro: qualquer coisa às três da manhã.
  kaede/neutro: Pior: a ração do Tobias. Ela me mordeu.
`);
// ----- Tobias -----
D('c_tobias1', `
  tobias/surpreso: Perdi! Perdi o Parafuso! Quer dizer, UM Parafuso, tenho muitos parafusos, mas esse anda e tem opinião!
  tobias/triste: Ele pegou meu sanduíche, um núcleo novinho e saiu batendo a porta. Nem sabia que ele alcançava a maçaneta.
  > Vocês brigaram?
    tobias/triste: Eu disse que ia trocar a perninha dele por uma melhor. Eu achei que ele ia gostar. É titânio!
  > Qual é a aparência dele?
    tobias/feliz: Desta altura! Uma lâmpada só! Expressão de decepção! É de fábrica, a expressão!
  tobias/determinado: Setenta por cento de chance de ele estar no mercado. Trinta de estar no comando do mercado.
  > Vamos achá-lo.
    tobias/riso: Isso! Eu fico aqui, para o caso de ele voltar! E porque a minha bota está colada no chão! Longa história! Cola!
    * aceita:c_tobias1
  > Ele volta sozinho.
    tobias/triste: Foi o que a minha mãe disse do meu pai.
`);
D('c_tobias1_rastro', `
  narrador: Pingos de óleo, migalhas de sanduíche e marcas de um pé só, arrastando de leve. Um bilhete preso com um rebite:
  narrador: "BIP. (Tradução anexa: não quero perna nova. Esta é a que você fez primeiro.)"
  pip/triste: Ai. Eu não tenho coração, mas alguma coisa aqui rangeu.
`);
D('c_tobias1_parafuso', `
  parafuso/triste: Bip.
  jogador: O Tobias está com a bota colada no chão, com medo de sair e você chegar.
  parafuso/surpreso: Bip?
  > Ele não vai trocar a perna.
    parafuso/feliz: Bip bip!
  > A perna manca é a sua, e pronto.
    parafuso/feliz: Biiip.
  narrador: O robozinho divide o sanduíche em dois. Um pedaço é para você. Tem um pouco de graxa. Está ótimo.
`);
D('c_tobias1_fim', `
  tobias/surpreso: PARAFUSO! Seu amontoado de sucata ingrato, eu estava MORRENDO de preocupação!
  parafuso/bravo: Bip.
  tobias/triste: ...Eu sei. Eu achei que melhorar era a mesma coisa que gostar. Desculpa. Perna velha, então. Mas deixa eu passar um óleo?
  parafuso/feliz: Bip bip bip!
  tobias/riso: Ele disse que vai com você! E que eu posso ir junto, se me comportar! Ei, quem é que manda aqui?
  > Ele.
    tobias/feliz: É, eu desconfiava.
  > Vocês dois são bem-vindos.
    tobias/feliz: Trezentos por cento de chance de a gente não se arrepender!
  * entra:tobias, laco:tobias*10
  tobias/determinado: Só me ajuda com a bota. É a cola boa.
`);
D('c_tobias2', `
  tobias/neutro: Achei no arquivo. A planta do Titã. Olha o cantinho: "E. Latoeiro". Olha o meu avental: "T. Latoeiro".
  tobias/riso: Haha. Que coincidência. Sobrenome comum. Tem uns... um. Tem um.
  > É o seu pai?
    tobias/triste: Ele saiu para consertar uma válvula quando eu tinha seis anos. Minha mãe deixou o prato na mesa até eu fazer dez.
  > Você quer mesmo saber?
    tobias/triste: Setenta por cento de mim, sim. Os outros trinta estão embaixo da bancada.
  tobias/determinado: Pergunta à Octávia? Eu não consigo. Ela me contratou sem entrevista. Agora eu fico pensando no porquê.
  > Eu pergunto.
    tobias/neutro: Se for ruim, me conta rápido. Igual a arrancar rebite.
    * aceita:c_tobias2
  > Vamos com calma.
    tobias/neutro: Calma. Sim. Vou ali montar uma coisa e desmontar.
`);
D('c_tobias2_octavia', `
  mestra_octavia/neutro: Fecha a porta.
  mestra_octavia/triste: Elias Latoeiro. O melhor de nós. Desenhou a locomotiva para levar gente ao mar. Eu mandei botar punhos nela.
  mestra_octavia/triste: Ele se trancou na cabine para sabotar a máquina por dentro. A caldeira pegou fogo. Nós dissemos à família: "acidente de válvula".
  jogador: E você deu um emprego ao Tobias.
  mestra_octavia/triste: Dei. É o que gente covarde faz em vez de pedir desculpa. Vá até a cabine. Se restou alguma coisa lá, é do menino.
`);
D('c_tobias2_cabine', `
  narrador: A cabine está preta de fuligem, menos o assento. Alguém o cobriu com um avental antes do fogo. Debaixo do avental há uma latinha.
  narrador: Dentro, um robozinho inacabado, uma lâmpada só, e um papel de desenho infantil: "PAPAI ESSE É O PARAFUZO ELE VAI SER MEU AMIGO".
  pip/triste: Ele estava construindo o seu desenho... digo, o desenho do Tobias. No intervalo. Escondido.
`);
D('c_tobias2_fim', `
  tobias/neutro: Rápido. Igual a rebite.
  jogador: Ele não foi embora. Ele tentou parar o Titã por dentro. E estava construindo isto.
  tobias/surpreso: ...Esse é o meu desenho. Eu errei "Parafuso". Eu tinha CINCO anos.
  parafuso/triste: Bip?
  tobias/triste: É, amigão. É o seu... é o seu irmão mais velho. Ele começou você antes de mim.
  narrador: Tobias põe o robozinho inacabado ao lado de Parafuso. Pega uma chave. Guarda a chave. Senta no chão entre os dois.
  tobias/feliz: Vou terminar ele. Devagar. Sem titânio. Vou usar as peças que ele tinha escolhido.
  tobias/determinado: E amanhã eu vou jantar com a minha mãe e tirar aquele prato da mesa. Ou pôr mais um. Ainda não decidi.
`);
D('tobias_parafuso', `
  tobias/feliz: Cada palavra! Ele só não concorda!
  parafuso/neutro: Bip.
  tobias/riso: Viu? Discordou de mim agora mesmo!
`);
D('tobias_octavia', `
  tobias/neutro: Ela grita "TRINTA SEGUNDOS" quando eu entro. Mas deixa a sopa dela na minha bancada todo dia e diz que esqueceu.
  tobias/feliz: Ela tem a pior memória para sopa que eu já vi.
`);
// ----- Nyx -----
D('c_nyx1', `
  nyx/neutro: Estão. A guarda, o bibliotecário e um cachorro. O cachorro é o único com método.
  nyx/riso: Dizem que roubei um grimório. Eu! Que devolvo os meus com três dias de atraso, como qualquer pessoa decente.
  > Você roubou?
    nyx/neutro: Se eu tivesse roubado, você não estaria me fazendo essa pergunta. Estaria procurando a sua carteira.
    jogador: ...
    nyx/riso: Está aqui, ó. Leve demais. Que tristeza.
  > Por que não foge?
    nyx/triste: Porque aí eu seria culpada de alguma coisa. Fugir eu já fiz. É cansativo e o serviço é péssimo.
  nyx/neutro: Fale com o velho. Ele grita baixo, dá para aguentar.
  > Vou descobrir quem foi.
    nyx/neutro: Que nobre. Que turista. Vou ficar aqui, tomando sol na sombra.
    * aceita:c_nyx1
  > Isso me parece problema seu.
    nyx/riso: Finalmente alguém com bom senso. Volte quando perder.
`);
D('c_nyx1_idris', `
  idris/bravo: Ela veio sete noites seguidas. Lia de pé, sem vela. Na oitava, o Grimório Pálido sumiu. O que o senhor{|a} pensaria?
  idris/triste: O pior é que eu gostava dela. Punha os livros de volta no lugar certo. Ninguém põe.
  jogador: Mais alguém rondava por aqui?
  idris/neutro: Uns peregrinos de máscara. Muito educados. Compraram postais.
  pip/surpreso: Peregrinos. De máscara. Educados. Postais. ...Vovô!
  idris/surpreso: ...Oh. Foram para as dunas do sul. Oh, céus. Eu dei DESCONTO a eles!
`);
D('c_nyx1_fim', `
  jogador: Eram cultistas. Recuperei o livro. Idris mandou pedir desculpas.
  nyx/surpreso: Ele pediu? Com palavras?
  jogador: E disse que você põe os livros no lugar certo.
  nyx/neutro: ...Que coisa de se notar.
  narrador: Ela abre o grimório numa página marcada com uma pena, lê duas linhas e o fecha depressa demais.
  nyx/triste: Conheço essa letra. Quem escreveu isto me ensinou a acender a primeira luz. Dizia que sombra é só luz com vergonha.
  > Quem?
    nyx/neutro: Um homem que esqueceu de se despedir. Assunto encerrado. Está ventando.
  nyx/riso: Vou com você. Não é gratidão. É que você atrai desgraça, e eu coleciono.
  * entra:nyx, laco:nyx*10
  nyx/neutro: Regras: não me acorde, não me puxe a cauda, não me pergunte se eu gosto de peixe. Eu gosto de peixe.
`);
D('c_nyx2', `
  nyx/triste: ...Reconheci o guarda-chuva.
  nyx/neutro: Eu tinha nove anos e outro nome. O culto me achou na rua. Ele me achou no culto. Eu era a que apagava as velas.
  nyx/triste: Ele me ensinou a ler. Sentava no chão. Pedia desculpa quando errava. O Rei sem Nome, o terror dos sete reinos, pedindo desculpa por causa de um "ç".
  > E por que você foi embora?
    nyx/triste: Um dia ele olhou para mim e não sabia quem eu era. Não foi maldade. Foi igual a uma vela. Aí eu apaguei o meu nome também. Pareceu justo.
  > Você ainda gosta dele.
    nyx/bravo: Que pergunta de turista!
    nyx/triste: ...Gosto.
  nyx/determinado: O nome está riscado num obelisco. Quero ver se ainda dói. Você vem ou vai ficar aí com essa cara de quem entende?
  > Vou.
    nyx/neutro: Leve luz. Eu finjo que não preciso.
    * aceita:c_nyx2
  > Quando você estiver pronta.
    nyx/neutro: Ninguém fica. Mas obrigada pela mentira.
`);
D('c_nyx2_obelisco', `
  narrador: Dezenas de nomes riscados a faca. Um deles, bem embaixo, na altura de uma criança: "Alva".
  narrador: Ao lado, numa letra de adulto, muito cuidadosa, alguém escreveu depois: "Alva. Alva. Alva. Não esquecer. Alva."
  narrador: E mais embaixo, já torto: "quem era Alva?"
  pip/triste: Ele tentou. Ele tentou muito.
`);
D('c_nyx2_fim', `
  jogador: Seu nome está lá. Ele escreveu do lado. Várias vezes. "Não esquecer."
  nyx/surpreso: ...
  nyx/triste: Ele escreveu?
  jogador: Até a letra entortar.
  narrador: Ela puxa o capuz para a frente. As orelhas ficam para fora. As orelhas tremem.
  nyx/triste: Quinze anos com raiva de um homem que estava gritando o meu nome para uma pedra.
  > Posso te chamar de Alva?
    nyx/riso: Se quiser perder um dedo. ...Uma vez por ano. No meu aniversário.
  > Você continua sendo a Nyx.
    nyx/neutro: Continuo. Só que agora por escolha, e não por birra. É um tecido melhor.
  nyx/determinado: Quando a gente chegar àquela torre, eu entro com você. Eu quero que ele leia o meu nome em voz alta. Os dois.
`);
D('nyx_mestre', `
  [!feita:c_nyx2] nyx/neutro: Um funcionário público. Próxima pergunta.
  [feita:c_nyx2] nyx/triste: Renato. Que nome mais... de vizinho. Eu esperava alguma coisa com mais trovão.
  [feita:c_nyx2] nyx/feliz: Combina com ele. O trovão era só o emprego.
`);
D('nyx_ronrona', `
  nyx/neutro: Não.
  narrador: Ela está ronronando.
  nyx/bravo: É o vento.
`);
// ----- Soren -----
D('c_soren1', `
  soren/triste: Desculpe. É frio. Não é frio.
  soren/neutro: Na cama do fundo está Maia, irmã do Olli. Um caco de Véu entrou no peito dela. Do tamanho de uma semente. Ela dorme há quatro dias.
  soren/triste: Eu sei o remédio. Eu sei o gesto. Mas da última vez que toquei numa criança que dormia, ela não acordou.
  > Você é o melhor que ela tem.
    soren/triste: Eu sei. É isso que me dá medo.
  > O que falta para o remédio?
    soren/neutro: Flores brancas, seis. E uma mão que não trema. As flores você consegue.
  soren/neutro: Traga as flores? Eu fico com ela. Conto histórias. Dizem que não escutam. Eu acho que escutam.
  > Trago.
    soren/feliz: Obrigado. Cuidado com a porta. Ela é baixa. Ou eu é que sou.
    * aceita:c_soren1
  > Eu volto em breve.
    soren/neutro: Volte. Eu não vou a lugar nenhum. Não caibo em muitos.
`);
D('c_soren1_volta', `
  soren/feliz: Brancas. Frescas. Você correu.
  narrador: As mãos dele são enormes. Ele separa as pétalas como quem vira a página de um livro alheio.
  soren/triste: Falta uma coisa que não é erva. Ela precisa de um motivo para virar para este lado. Pergunte ao Olli o que a irmã mais gosta no mundo.
`);
D('c_soren1_olli', `
  olli/triste: A Maia? Ela gosta de ganhar de mim. Na guerra de neve. Ela sempre ganha.
  olli/surpreso: ...E de quando eu canto errado! A música que não pode! Eu cantava errado, e ela acordava só pra me CORRIGIR!
  olli/determinado: Se eu cantar BEM errado, será que ela fica com raiva e acorda?
  jogador: Olli, isso é genial.
`);
D('c_soren1_fim', `
  narrador: Olli está em pé num banquinho, cantando a canção proibida com todas as notas erradas. Todas. Dá um certo trabalho.
  narrador: Soren põe a mão no peito da menina. Treme. Ele respira. Para de tremer.
  narrador: Uma semente de luz sai entre os dedos dele e se apaga. Silêncio. Então, uma voz pequena, furiosa: "é 'LUA', Olli, não é 'TUA'!"
  soren/surpreso: ...Bom dia, Maia.
  soren/triste: Bom dia. Bom dia. Desculpe, estou molhando o seu cobertor.
  jogador: As suas mãos não estão frias, Soren.
  soren/feliz: Não. Que coisa. Não estão.
  soren/determinado: Há cacos de Véu caindo no mundo inteiro. Não quero esperar que as crianças cheguem até mim. Posso ir com você? Eu como pouco. Isso não é verdade. Eu como bastante.
  * entra:soren, laco:soren*10
`);
D('c_soren2', `
  soren/triste: Eirik. Oito anos. Pedia para eu mostrar a barba e contava os fios.
  soren/triste: O rei acha que foi a música. Eu deixei. Achei que a raiva o manteria de pé. Manteve. Sete anos de pé, sem dobrar o joelho.
  > O que aconteceu na última noite?
    soren/triste: Ele acordou. Só um instante. Disse uma coisa. Eu prometi contar ao pai e não contei.
  > Você precisa contar.
    soren/triste: Eu sei. Eu carrego troncos. Eu carrego gente. Isso eu não consigo levantar sozinho.
  soren/neutro: O trenó dele ficou no ninho. Se você o trouxesse, talvez a frase viesse junto.
  > Eu busco o trenó.
    soren/neutro: É vermelho. Pequeno. Tudo nele era pequeno e muito barulhento.
    * aceita:c_soren2
  > Vamos com calma.
    soren/neutro: Sim. Sete anos com calma. ...Talvez não com tanta.
`);
D('c_soren2_treno', `
  narrador: Entre os cristais do ninho, um trenó vermelho, sem um arranhão. Alguém o colocou longe do vento.
  narrador: Em volta dele, no gelo, um círculo perfeito, do tamanho de um dragão que dormiu enrolado ali muitas noites.
  pip/triste: O dragão guardou. Ele ouviu o menino cantar e guardou o trenó.
`);
D('c_soren2_ivarr', `
  rei_ivarr/surpreso: ...Está inteiro.
  jogador: Skaldrun guardou. Dormia em volta dele. Acho que esperava a próxima música.
  rei_ivarr/triste: Sete anos odiando o único outro bicho no mundo que sentia falta do meu menino.
  soren/triste: Majestade. Na última noite ele acordou. Eu devia ter contado.
  rei_ivarr/triste: ...Conte agora.
  soren/triste: Ele disse: "Fala pro papai que não foi a música. Foi a neve. A neve não sabe".
  narrador: O rei de Nívea, que derruba portas com a voz, não faz barulho nenhum. Fica ali, com a mão enorme em cima do trenó.
  rei_ivarr/triste: "A neve não sabe." Oito anos. Oito anos e já sabia perdoar a neve.
`);
D('c_soren2_fim', `
  soren/neutro: Ele me abraçou. O rei. Estalou alguma coisa. Acho que foi minha. Acho que era para estalar.
  jogador: Como você está?
  soren/triste: Leve. Estranho. Eu bati a cabeça em três portas hoje e não pedi desculpas a nenhuma.
  soren/feliz: Ele mandou pendurar o trenó na sala do trono. Na altura das crianças. Já tem duas brigando para sentar nele.
  soren/feliz: Fiz chá. Este está quente. Desta vez eu não soprei. Achei que você ia querer soprar.
`);
D('soren_porque', `
  soren/neutro: Eu ia ser guerreiro. Todo mundo olhava para mim e já me entregava um machado.
  soren/feliz: Um dia segurei um passarinho com a asa quebrada. Ele não teve medo. Pensei: então é para isso que serve uma mão grande.
`);
D('soren_dificil', `
  [feita:c_soren2] soren/feliz: Um rei. Levou sete anos e um trenó.
  [!feita:c_soren2] soren/triste: A que não deu certo. As outras são fáceis de contar.
`);

// ----- Primeira conversa de estrada, depois que cada um entra no grupo -----
D('lyra_ola', `
  lyra/feliz: Primeira noite de estrada! Fiz uma lista de coisas que uma escudeira profissional leva: corda, pedra de amolar, biscoito.
  lyra/surpreso: Esqueci a corda. E a pedra.
  > E o biscoito?
    lyra/triste: O biscoito eu não esqueci. O biscoito eu comi.
  > A gente se vira.
    lyra/determinado: Isso! "A gente se vira." Vou bordar no estandarte. Assim que eu aprender a bordar.
  lyra/neutro: Ei. Obrigada por me levar a sério. Eu sei que é difícil. Eu mesma só consigo às terças.
`);
D('kaede_ola', `
  kaede/neutro: Regras de viagem. Eu durmo na árvore. Eu como primeiro. Se eu levantar a mão, você para.
  jogador: E se eu levantar a mão?
  kaede/surpreso: ...Ninguém nunca perguntou. Aí eu paro.
  kaede/feliz: Hm. Gostei dessa regra. Está valendo.
`);
D('tobias_ola', `
  tobias/feliz: Fiz um crachá para você! Está escrito "Não é culpa {dele|dela}". É para a seguradora!
  parafuso/feliz: Bip.
  tobias/neutro: O Parafuso pergunta se no seu mundo também tem robô.
  > Tem. Mas nenhum divide o lanche.
    parafuso/feliz: Biiip!
    tobias/riso: Ele disse que vocês são um povo atrasado!
  > Tem um que varre a casa.
    parafuso/surpreso: Bip?!
    tobias/surpreso: Ele quer saber se está tudo bem com ele. Se ele tem férias.
`);
D('nyx_ola', `
  nyx/neutro: Você ronca. A escudeira fala dormindo. O gigante pede desculpas à barraca. É o pior grupo que já observei.
  jogador: E você ficou acordada observando?
  nyx/bravo: Eu estava de guarda.
  nyx/triste: ...Fazia tempo que eu não ouvia tanta gente respirando. É um barulho irritante. Não parem.
`);
D('soren_ola', `
  soren/neutro: Fiz um inventário. Você tem três arranhões, um calo e saudade. Os arranhões eu já resolvi.
  > E a saudade?
    soren/feliz: Essa a gente não trata. A gente divide. Me conta uma coisa da sua casa. Pode ser pequena.
    jogador: Tem uma lâmpada na cozinha que pisca. Eu sempre digo que vou trocar.
    soren/feliz: Que bom. Agora eu também me lembro dela.
  > E o calo?
    soren/feliz: O calo é de andar. Esse eu deixo. É a parte bonita.
`);

// ================= 4. CONVERSAS SEM MISSÃO =================
D('pip_origem', `
  [!feita:p19_confissao] pip/feliz: Sou um espírito-guia de primeira classe, licenciado, com garantia de um século!
  [!feita:p19_confissao] pip/neutro: Antes disso... não sei. Tem um "antes" em branco. Todo sistema tem um pedaço em branco. É normal. É normal, né?
  [feita:p19_confissao] pip/neutro: Eu era um chaveiro. De raposa. Custou uns trocados numa barraquinha, eu acho.
  [feita:p19_confissao] pip/feliz: Alguém olhou para um monte de chaveiros e escolheu a MIM. Você tem noção?
`);
D('pip_dica', `
  * @dica
  pip/feliz: Consultando o sistema... pronto. {dica}
`, { dica: () => { const H = Historia, r = H.rastreada(), L = ['Tocha não é só bonita: sombra detesta luz.', 'Sem saber para onde ir? O diário abre com J. Eu ilustrei. Mentira, mas eu queria.', 'Todo quadro de guilda paga. O de Nívea paga em sopa também.', 'Se um lugar estiver quieto demais, é porque vem golpe.', 'Fale com todo mundo duas vezes. A segunda é quando eles gostam de você.', 'As capitais guardam papéis rasgados em cantos secretos. Eu só estou comentando.'];
  Historia.estadoSalvo.nomes.dica = r && Math.random() < .6 ? `O próximo passo é: "${r.texto}". Eu ia dizer com mais suspense, mas você parece com pressa.`
    : L[Math.random() * L.length | 0];
  } });
D('pip_rei', `
  pip/triste: Eu lembro de balançar. Ele corria muito. Sempre atrasado. Eu batia no zíper: tlim, tlim, tlim.
  pip/triste: Ele falava comigo quando estava nervoso. Baixinho, para ninguém ver. Dizia: "vai dar tempo, vai dar tempo".
  [!feita:p24_escolha] pip/determinado: Vai dar tempo.
  [feita:p24_escolha] pip/feliz: Deu tempo.
`);
D('nerine_porque', `
  nerine/neutro: Você quer que eu diga que foi escolhid{o|a}. Todos querem.
  nerine/triste: Você estava num trem, estava cansad{o|a} e fechou os olhos. Foi só isso. O resto, tudo o resto, foi você quem fez depois.
`);
D('nerine_casa', `
  [!feita:p19_confissao] nerine/triste: ...Amanhã a gente conversa sobre isso.
  [!feita:p19_confissao] narrador: Ela leva a mão à boca, como se a palavra tivesse saído sozinha.
  [feita:p19_confissao] nerine/neutro: Eu, não. Ele, talvez. E o trem só para uma vez. É a resposta inteira. Desta vez não falta nenhum pedaço.
`);
D('helia_insonia', `
  rainha_helia/neutro: Há onze anos sonhei que apagava uma vela e, na manhã seguinte, uma vila tinha sumido do mapa. Coincidência, disseram.
  rainha_helia/triste: Desde então, eu fico de olho nas velas.
  [ato:5] rainha_helia/feliz: Ontem dormi nove horas. Acordei em pânico. Fui contar. Estavam todas acesas. Alguém tinha contado por mim.
`);
D('helia_divida', `
  rainha_helia/neutro: Mandei fazer a conta. Os escribas pararam no terceiro ano e pediram para falar com um padre.
`);
D('ren_poemas', `
  daimyo_ren/neutro: Meu pai governava pela espada. As pessoas tinham medo de vir falar com ele. Eu leio poemas ruins.
  daimyo_ren/feliz: Agora vêm todos, nem que seja para reclamar do poema. É assim que descubro o que está errado na província. Não conte.
`);
D('ren_oni', `
  daimyo_ren/neutro: Era um guarda. Humano, dizem. Mandaram que esperasse o fim da guerra. Esqueceram de avisar que ela tinha acabado.
  daimyo_ren/triste: Raiva guardada cria chifre. É um provérbio daqui. Acabei de inventar.
`);
D('thaliel_pacto', `
  anciao_thaliel/triste: Estava. Eu segurei o tinteiro. Alguém perguntou se era certo. Alguém respondeu que era necessário.
  anciao_thaliel/neutro: Preste atenção quando usarem uma palavra no lugar da outra.
`);
D('thaliel_tempo', `
  anciao_thaliel/neutro: É como morar numa casa onde os móveis vão embora. A casa continua. Você é que vai batendo no lugar onde ficava a mesa.
`);
D('ivarr_silencio', `
  [!feita:n3_cancao] rei_ivarr/bravo: PORQUE EU MANDEI!
  [!feita:n3_cancao] rei_ivarr/triste: ...Porque eu pedi. É diferente. Eu pedi e todos obedeceram, e aí ficou tarde para despedir.
  [feita:n3_cancao] rei_ivarr/riso: QUEM DISSE QUE NÃO CANTA? Ontem cantamos até as TRÊS! Fui proibido pelos vizinhos!
`);
D('ivarr_dragao', `
  rei_ivarr/neutro: Meu avô dizia que ele era o cobertor do mundo. Que a neve era para a terra dormir. Eu era criança, achava bonito.
`);
D('octavia_titulo', `
  mestra_octavia/neutro: "Presidente" é quem assina. "Mestra" é quem sabe fazer. Metade do meu dia eu sou uma, metade sou a outra. Adivinha qual metade me dá azia.
`);
D('octavia_loco', `
  mestra_octavia/feliz: Oitenta toneladas. Doze rodas. Ia até o mar em nove horas. O apito dava para ouvir de Alvorada.
  mestra_octavia/triste: Nunca chegou a ir ao mar. Nenhuma de nós duas foi.
`);
D('zahira_preco', `
  sultana_zahira/riso: Tudo! Água, sombra, silêncio, conselho. Este foi de graça, viu? Não. Me deve um figo.
  [feita:g3_poco] sultana_zahira/feliz: Quase tudo. Tenho uma moeda aqui que não está à venda. Já me ofereceram um palácio. Eu tenho palácio.
`);
D('zahira_verme', `
  sultana_zahira/neutro: O deserto era o quintal dele. Nós chegamos, pusemos cadeiras e chamamos de sultanato. Depois reclamamos do barulho.
`);
D('alba_ceu', `
  capita_alba/riso: Cortando corda! Zéfira ficava num platô, presa por oitenta âncoras. Minha bisavó cortou setenta e nove.
  capita_alba/neutro: A última ela deixou. A Coluna de luz, lá embaixo. Ela disse: "vai que alguém muda de ideia".
`);
D('alba_nerine', `
  capita_alba/neutro: Acredito que ela quis ajudar. Metade dos desastres que eu conheço começou assim.
  [feita:p19_confissao] capita_alba/feliz: Mas pediu desculpa. Deusa pedindo desculpa! Rainha nenhuma tinha feito isso. Subiu no meu conceito. Dois palmos.
`);
D('brites_perna', `
  brites/neutro: Dragão de gelo. Perna esquerda. Eu disse "é só um arranhão" e caí para o lado.
  brites/riso: Depois virei burocrata. Dói mais, mas a comida é melhor.
`);

// ================= 5. SEGREDOS E GUILDA =================
D('entrega_guilda', `
  @/surpreso: Para mim? Tem remetente?
  jogador: Tem uma mancha. Pode ser um remetente.
  @/feliz: Ah! Então eu sei de quem é. Obrigad{o|a} por não abrir. ...Você não abriu, né?
  > Não.
    @/riso: Que pena. Eu queria saber se fazia barulho.
  > Um pouquinho.
    @/riso: E piscou para você também? É normal.
`);
D('w1_ovos', `
  narrador: O carvão pega. O dragão de pedra parece se curvar um pouco mais sobre o ninho. Deve ser a luz.
  narrador: Um dos ovos racha. Um focinho turquesa, do tamanho de um polegar, espirra uma faísca e olha para você com enorme desconfiança.
  > Oi, pequeno.
    narrador: Ele morde o seu dedo. Não dói. Depois dorme em cima dele.
  > Eu não sou a sua mãe.
    narrador: Ele discorda.
  narrador: Antes de sair, você encosta a mão no focinho de pedra. Está morno. Só por um instante, está morno.
  * @nasce
`, { nasce: () => { const G = window.VEU, P = G.player; if (Reg.bicho.filhote_dragao) { const q = Historia.espalha(P.x, P.y, P.z, 3) || [P.x, P.y, P.z]; const e = G.ents.cria('filhote_dragao', ...q, { time: 'aliado', nome: 'Faísca' }); if (e && typeof Fx !== 'undefined') Fx.solta('estrela', e.x, e.y + .6, e.z); } } });
D('w2_altar', `
  narrador: O aviso está coberto por trezentas assinaturas de heróis que tentaram. Você raspa o musgo da primeira linha.
  narrador: "Isto não é uma prova de valor. É um marco de obra. Favor não puxar. Segura a colina. Grat{o|a}, a prefeitura."
  jogador/riso: ...
  pip/riso: Trezentos heróis! TREZENTOS! Tem gente que fez dieta!
  narrador: Embaixo há uma caixa de achados e perdidos. Dentro dela, um montante bem razoável, com a etiqueta "esquecido por um herói frustrado".
`);
D('w3_peito', `
  narrador: O núcleo encaixa com um suspiro. Uma por uma, as luzes sobem pelo peito, pelo pescoço, pelos olhos.
  narrador: O gigante não se levanta. Ele olha para baixo, bem devagar, e abre a mão. Na palma há um ninho de passarinho.
  narrador: Ele torna a fechar a mão em concha em volta do ninho. As luzes baixam, até ficarem da cor de uma lamparina.
  pip/feliz: Ele acordou só para ver se estavam bem.
  narrador: No assento da cabine, uma chave de ignição tilinta. Parece um presente. Ou uma gorjeta.
`);
D('w4_carta', `
  tadeu/triste: Uma carta. Para a minha sogra. Faz seis anos que eu escrevo a mesma linha: "Dona Zulmira, sobre a Rosa..."
  jogador/surpreso: Zulmira? A padeira?!
  tadeu/triste: Eu casei com a filha dela e disse: "vou ali fazer fortuna e volto na sexta". Era uma sexta.
  > Me dá essa carta.
    tadeu/surpreso: Mas ela só tem uma linha!
    jogador: É a linha que falta.
    * aceita:w4_carta
  > Termine de escrever primeiro.
    tadeu/triste: É. Mais uns seis anos.
`);
D('w4_zulmira', `
  zulmira/surpreso: Tadeu? O TADEU? Vivo?!
  zulmira/bravo: Seis anos! A Rosa rodou metade dos reinos atrás desse desmiolado! E ele está ONDE?
  jogador: No Abismo. Vendendo guarda-sol.
  zulmira/riso: No Ab... HA! Só ele! Só ele, meu bem! Ai, minha barriga!
  zulmira/triste: Diz para ele que a neta fez cinco anos. Que ela tem o queixo dele, coitadinha. E que hoje é sexta-feira.
`);
D('w4_fim', `
  tadeu/triste: E então? Ela rasgou? Ela cuspiu?
  jogador: Ela riu. E disse que a sua filha fez cinco anos. E tem o seu queixo.
  tadeu/surpreso: Eu tenho uma... Eu tenho uma FILHA?
  jogador: E que hoje é sexta-feira.
  narrador: Tadeu olha para a banca. Para os guarda-sóis. Para a vista panorâmica. Pega o chapéu.
  tadeu/riso: LIQUIDAÇÃO! LIQUIDAÇÃO TOTAL! Leva tudo! Só não leva o guarda-sol vermelho, que é para a menina!
`);
D('w5_junta', `
  narrador: Sete pedaços de papel. Você os encosta uns nos outros, e as bordas se procuram sozinhas.
  narrador: É uma página de caderno, de linhas azuis. A letra é redonda, de quem escreve com pressa: "COISAS PARA FAZER QUANDO CHEGAR EM CASA".
  narrador: "1. Pedir desculpa pra mãe pelo atraso. 2. Comer. 3. Devolver o casaco. 4. Dormir na MINHA cama. 5. Contar tudo pra alguém. 6. Ninguém vai acreditar. 7. Contar mesmo assim."
  jogador/triste: Ele rasgou em sete e escondeu cada pedaço no reino em que tinha feito um amigo.
  pip/triste: O número três está riscado e escrito de novo. "Descobrir DE QUEM é o casaco."
`);
D('w7_faixa', `
  narrador: No meio da faixa de pedestre, um escudo redondo de Solária. Pela marca na poeira, faz muito tempo que os carros desviam dele.
  narrador: Alguém encostou ao lado um papelão, com letra redonda: "ACHADO. Dono, favor retirar. (Eu esperei um pouco.)"
  jogador/riso: Ele pôs um aviso.
  pip/triste: Ele sempre foi assim. ...Eu acho. Eu acho que eu me lembro.
`);
D('w7_lyra', `
  lyra/surpreso: Esse é o MEU escudo? O da poça?!
  jogador: Estava numa faixa de pedestre. Com um bilhete.
  lyra/neutro: "Eu esperei um pouco." Quem escreveu isso?
  > O Rei sem Nome.
    lyra/triste: O Rei achou o meu escudo e... guardou? Para mim?
    lyra/bravo: Ah, não. Assim fica difícil bater nele!
  > Alguém que também perdeu coisas.
    lyra/triste: Então ele sabe como é ficar olhando para o lugar onde a coisa estava.
  lyra/determinado: Este agora é seu. Mandei endireitar, polir e brigar com ele. Escudo que atravessa mundos não pode ficar com quem tropeça em degrau.
`);
D('w6_capivara_fim', `
  narrador: Você deposita as três maçãs. A capivara olha para elas. Olha para você. Olha para o horizonte.
  narrador: O silêncio é longo e cheio de vapor. Você sente que está sendo avaliad{o|a} por uma inteligência que já superou a pressa.
  narrador: Ela come uma maçã. Empurra a segunda para você. A terceira ela equilibra na cabeça, ao lado da laranja.
  pip/surpreso: Ela te promoveu.
  narrador: Você não sabe a quê. Mas dorme melhor naquela noite.
`);

// ================= 6. LIVROS, PEDRAS E CANTOS SECRETOS =================
// [título, texto, tipo]. '|' separa páginas. Lidos uma vez, ficam no diário e dão um pouco de experiência.
const L = {
  l_mapa: ['Guia do Viajante Prudente, vol. 1',
    'Capítulo um: não viaje.|Capítulo dois: se o senhor chegou até aqui, é porque ignorou o capítulo um. Leve meias.', 'livro'],
  l_gosma: ['Tratado da Gosma', '"A gosma não sente ódio. A gosma sente fome e curiosidade, nessa ordem." Alguém anotou na margem: "igual ao meu cunhado".',
    'livro'],
  l_colosso: ['A Muralha em Nove Dias', '"No nono dia o Colosso perguntou onde podia se sentar. Ninguém tinha pensado numa cadeira."', 'livro'],
  l_veu: ['História Breve do Véu', '"O Véu não é uma parede. É uma cortina. Do outro lado também há alguém segurando a ponta, com o mesmo medo."', 'livro'],
  l_receita: ['Broas de Alvorada',
    '"Fubá, leite, erva-doce e um segredo." A página do segredo foi arrancada. Atrás está escrito: "paciência, seus gulosos. Z."', 'livro'],
  l_haicai: ['Obras Completas do Daimyo Ren, tomo IV',
    '"A rã na lagoa. Ela pula. Ela pula. Ela pula. Fim."|Alguém carimbou: DEVOLVIDO SEM LEITURA. O carimbo tem a letra do daimyo.', 'livro'],
  l_oni: ['Contos do Bosque Rubro',
    '"O guarda perguntou quando podia ir embora. Responderam: quando a guerra acabar. A guerra acabou, e ele ficou, por educação."', 'livro'],
  l_arvore: ['Botânica Sentimental',
    '"A Grande Árvore perde uma folha quando morre um morador e ganha duas quando alguém ri sem querer. A contabilidade é deficitária."', 'livro'],
  l_inverno: ['Sobre Dragões e Fevereiros', '"Skaldrun não odeia o verão. Nunca o apresentaram."', 'livro'],
  l_vapor: ['Manual da Caldeira 7', '"Em caso de incêndio, corra. Em caso de apito, abrace alguém: acabou o turno."', 'livro'],
  l_trilhos: ['Memorial da Ferrovia', '"O projetista não quis pagamento. Pediu apenas que o trem passasse por um lugar onde chovesse."', 'livro'],
  l_oasis: ['Contas do Primeiro Sultão', '"Receita: um oásis. Despesa: uma pessoa. Observação: não anotar a despesa."|A observação está anotada.', 'livro'],
  l_baleia: ['Partituras de Zéfira', 'Pentagramas compridos, uma nota por página. No rodapé: "respirar aqui". Trezentas páginas adiante: "respirar aqui".',
    'livro'],
  l_amor: ['Cartas Não Enviadas, coletânea', '"Meu bem, hoje não aconteceu nada, e eu queria te contar cada detalhe."', 'livro'],
  l_piada: ['Mil e Uma Piadas de Taverna', 'Só tem uma. Está escrita mil e uma vezes. Na última ela fica boa.', 'livro'],
  l_treze: ['Inventário das Torres', '"Torres: doze. (Conferir.) Doze. (Conferir à noite.) Treze. (Não conferir mais.)"', 'livro'],
  p_runa1: ['Runas do primeiro pacto', 'A pedra está quente. As runas dizem: SEIS MÃOS ASSINARAM. Mais embaixo, muito menor: a minha tremeu.', 'pedra'],
  p_runa2: ['Runa do caminhante', 'QUEM VEM DE FORA NÃO FAZ SOMBRA NO PRIMEIRO DIA. NO SEGUNDO, FAZ DUAS.', 'pedra'],
  p_runa3: ['Runa partida', 'Metade da frase caiu com a pedra. Sobrou: ...E NINGUÉM FOI BUSCÁ-LO.', 'pedra'],
  p_runa4: ['Runa da Guardiã', 'AMANHÃ. AMANHÃ. AMANHÃ. AMANHÃ. A última está riscada com tanta força que rachou a pedra.', 'pedra'],
  s_templo_musgo: ['O deus do musgo', 'Um altar tão antigo que o deus já se aposentou. Deixou um bilhete em musgo: "Volto logo. Reguem-se."', 'segredo'],
  s_cripta: ['A sétima cova',
    'Seis caixões com brasões de reis. Um sétimo, menor, sem brasão e vazio. Dentro da tampa, arranhado por dentro ou por fora, não dá para saber: AINDA NÃO.',
    'segredo'],
  s_circulo_runico: ['Círculo de runas',
    'No centro, a relva cresce em espiral. Se você ficar bem quiet{o|a}, dá para ouvir uma voz de alto-falante, muito longe, dizendo o nome de uma estação.',
    'segredo'],
  s_biblioteca_enterrada: ['A última estante',
    'A areia engoliu tudo, menos um livro de criança aberto no meio. "Era uma vez um rei que não sabia que estava perdido." O resto das páginas é areia.',
    'segredo'],
  s_ilha_templo: ['Templo que ninguém visita',
    'Uma oferenda fresca: arroz, uma flor e um botão de plástico azul. O botão tem quatro furos e nenhum reino que saiba fabricá-lo.', 'segredo'],
  s_jardim_secreto: ['Jardim sem dono', 'Um banco para dois, gasto de um lado só.', 'segredo'],
  s_vila_deserto: ['Do alto da cúpula',
    'Alguém entalhou na pedra um mapa do céu e marcou com um xis o lugar onde não há estrela nenhuma. "Daqui eu vim. Acho."', 'segredo'],
  s_ponte_coberta: ['Debaixo da ponte', 'Riscos na madeira, em grupos de cinco. Você conta. São quatro mil e quinze dias. Onze anos.', 'segredo'],
  s_cidadela_umbral: ['Quarto do rei',
    'Não há trono neste quarto. Há um colchão no chão, um despertador desenhado na parede e, em volta dele, trezentos anos de tentativas de lembrar o número do apartamento.',
    'segredo'],
  s_chegada_astral: ['Ninho de estrelas', 'Uma bacia de pedra cheia de luz. No fundo, moedas de sete reinos e um bilhete de metrô.', 'segredo'],
  s_torre_eco: ['O parapeito',
    'Daqui se vê a cidade inteira. Todas as janelas estão acesas, menos uma. Ele nunca conseguiu lembrar se a mãe deixava a luz acesa.', 'segredo'],
  s_chegada_eco: ['Último vagão', 'Bancos azuis. Um lugar ainda morno.', 'segredo'],
  s_farol: ['Casa de máquinas', 'Um diário de bordo com uma frase por dia. "Nada." "Nada." "Nada." "Golfinhos!" "Nada."', 'segredo'],
  s_navio_caido: ['Porão do navio', 'O diário do capitão acaba assim: "caímos, mas com estilo".', 'segredo'],
  s_generico: ['Canto esquecido',
    'Alguém passou por aqui há muito tempo e deixou o nome na parede. O tempo levou quase todas as letras. Você passa o dedo sobre o que sobrou.', 'segredo'],
  c_solaria: ['Nicho atrás da pedra', 'Um pedaço de papel de linhas azuis, dobrado em quatro. Nele, uma linha só: "1. Pedir desculpa pra mãe pelo atraso."',
    'segredo'],
  c_hana: ['Atrás da lanterna', 'Um pedaço de papel de linhas azuis, com uma mancha de chá: "2. Comer." Está sublinhado três vezes.', 'segredo'],
  c_sylva: ['Dentro do tronco', 'Um pedaço de papel de linhas azuis, colado com seiva: "4. Dormir na MINHA cama."', 'segredo'],
  c_nivea: ['Sob a geada', 'Um pedaço de papel de linhas azuis, duro de gelo: "3. Devolver o casaco." Riscado. Embaixo: "3. Descobrir DE QUEM é o casaco."',
    'segredo'],
  c_forja: ['Atrás do rebite', 'Um pedaço de papel de linhas azuis, com digitais de graxa: "5. Contar tudo pra alguém."', 'segredo'],
  c_miragem: ['Sob a areia fina', 'Um pedaço de papel de linhas azuis, quase apagado de sol: "6. Ninguém vai acreditar."', 'segredo'],
  c_zefira: ['Preso no vento', 'Um pedaço de papel de linhas azuis que gira sem cair: "7. Contar mesmo assim."', 'segredo'],
  s_alvorada: ['Marcas na pedra',
    'Alturas de criança riscadas na parede, com nomes. A mais alta diz "Hélia, 12 anos". A que está ao lado não tem nome e é da altura de um adulto.',
    'segredo'],
  s_hanamori: ['Pedra dos pedidos', 'Tirinhas de papel com pedidos. Uma está em branco. Amarraram-na com mais cuidado do que todas as outras.', 'segredo'],
  s_folhalta: ['Oco da raiz', 'Um telhadinho de brinquedo, feito de casca. Embaixo: "para não chover na Thaliel".', 'segredo'],
  s_cristalia: ['Gaveta de gelo', 'Um cachecol de tricô malfeito, muito comprido. A etiqueta diz: "Primeira tentativa. Não riam."', 'segredo'],
  s_engrena: ['Fundo falso', 'Desenhos de trem, dezenas. Em todos eles há uma mulher na janela do prédio ao fundo, acenando.', 'segredo'],
  s_safira: ['Parede oca', 'Uma lista de palavras com tradução. "Pão: pão. Água: água. Saudade:" e um espaço em branco. Ninguém soube traduzir.', 'segredo'],
  s_zefira: ['Caixa de nuvem', 'Uma pedra pequena amarrada a uma corda cortada. Na pedra: "setenta e nove".', 'segredo'],
};
const LORE = Historia.povo.LORE;
for (const k in L) LORE[k] = { titulo: L[k][0], texto: L[k][1].replace(/\|/g, ' '), tipo: L[k][2], paginas: L[k][1].split('|') };
const paginas = (k, fim, faz) => {
  const P = LORE[k].paginas, nos = {};
  P.forEach((t, i) => { nos['p' + i] = { quem: 'narrador', expr: 'neutro', fala: t, vai: i < P.length - 1 ? 'p' + (i + 1) : null }; });
  const u = nos['p' + (P.length - 1)]; if (fim) { u.vai = 'z'; nos.z = fim; } if (faz) nos.p0.faz = faz; return { inicio: 'p0', nos };
};
const le = (k, fim, faz) => Historia.conversa(null, paginas(k, fim, () => { Historia.leu(k); if (faz) faz(); }));
const LIVROS = { solaria: ['l_colosso', 'l_receita', 'l_treze', 'l_mapa'], hana: ['l_haicai', 'l_oni', 'l_amor'], sylva: ['l_arvore', 'l_gosma', 'l_veu'],
  nivea: ['l_inverno', 'l_amor', 'l_piada'], forja: ['l_vapor', 'l_trilhos', 'l_mapa'], miragem: ['l_oasis', 'l_veu', 'l_piada'],
  zefira: ['l_baleia', 'l_mapa', 'l_amor'] };
Historia.povo.LIVROS = LIVROS;                                                  // usado por js/mais/missoes.js
const RUNAS = ['p_runa1', 'p_runa2', 'p_runa3', 'p_runa4'], CAPITAL = {}; for (const r in REINOS) CAPITAL[REINOS[r].capital] = r;
// Missões que começam num lugar: guarda a posição para o alvo
const comeca = (k, m) => () => { Historia.aceita(k, { pos: { x: m.x, y: m.y, z: m.z, dim: window.VEU ? VEU.dim : 0, r: 3 } }); };
const nova = k => Historia.podeAceitar(k), sim = (t, k, m) => ({ quem: 'jogador', expr: 'determinado', fala: t, vai: null, faz: comeca(k, m) });
const EVENTO = {                                                               // obra → { nome, abre(marca) } quando há missão a começar ali
  dragao_petrificado: ['w1_ninhada', 'Ovos de dragão', 'O dragão morreu enrolado e virou pedra assim, com os ovos no meio. Todos frios. Todos, menos um.',
    'Se eu mantiver aquecido... Preciso de carvão. Muito.'],
  espada_na_pedra: ['w2_espada', 'Altar da espada',
    'Uma espada maior que uma casa, cravada na colina. Há uma placa, mas o musgo e as assinaturas dos heróis cobriram tudo. Você ouve passos. Mais heróis.',
    'Fila única, pessoal.'],
  robo_adormecido: ['w3_robo', 'Cabine do gigante',
    'Uma cadeira pequena, uma manta dobrada e, no painel, uma luz fraca que pisca. Embaixo dela, um encaixe vazio em forma de núcleo de vapor.',
    'Ele só está sem bateria.'],
};
Historia.povo.leitura = {
  segredo(m) {
    const G = window.VEU, o = G && G.world.obras.get(m.id.split('#')[0]); if (!o || m.quem === 'sino_baleia') return null;
    const S = Historia.estadoSalvo, ev = EVENTO[o.key], r = CAPITAL[o.key], lido = S.lidos['m:' + m.id];
    if (ev && nova(ev[0])) return { nome: ev[1], usa: () => Historia.conversa(null, { inicio: 'a', nos: { a: { quem: 'narrador', fala: ev[2], vai: 'b' },
      b: sim(ev[3], ev[0], m) } }) };
    if (ev || lido || (o.key === 'chegada_eco' && Historia.estado('p22_banco') !== 'feita')) return null; const marca_ = () => { S.lidos['m:' + m.id] = 1; };
    if (r) {
      const c = 'c_' + r, primeiro = !Historia.flags['pedaco_' + r];
      return { nome: 'Canto secreto', usa: () => le(primeiro ? c : 's_' + o.key, null, () => {
        marca_();
        if (primeiro) {
          Historia.flags['pedaco_' + r] = 1; Historia.depois(() => { if (nova('w5_bilhetes')) Historia.aceita('w5_bilhetes'); else Bus.emit('mochila'); });
        }
      }) };
    }
    const k = LORE['s_' + o.key] ? 's_' + o.key : 's_generico'; return { nome: LORE[k].titulo, usa: () => le(k, null, marca_) };
  },
  bloco(h) {
    const b = BLOCKS[h.b]; if (!b) return null; const n = hash3(h.x, h.y, h.z, 7), G = window.VEU;
    if (b.key === 'estante') {
      let r = 'solaria', bd = 1e9;
      for (const q in REINOS) { const l = Historia.lugar(REINOS[q].capital), d = Math.hypot(l.x - h.x, l.z - h.z); if (d < bd) { bd = d; r = q; } }
      const L_ = G.dim === 0 ? LIVROS[r] : ['l_veu', 'l_amor'], k = L_[n % L_.length]; return { rotulo: 'Ler', nome: LORE[k].titulo, usa: () => le(k) };
    }
    if (b.key === 'runa' || b.key === 'runa_rubra') {
      const k = RUNAS[n % RUNAS.length]; return { rotulo: 'Ler', nome: 'Pedra com runas', usa: () => le(k) };
    }
    return null;
  },
};
// A capivara tem assuntos a tratar
const antes = Historia.povo.candidatos;
Historia.povo.candidatos = P => {
  const L_ = antes(P), G = window.VEU;
  if (nova('w6_capivara') && Historia.estado('p03_guilda') === 'feita') for (const e of G.ents.list) if (e.tipo === 'capivara' && !e.morto
    && Math.hypot(e.x - P.x, e.z - P.z) < 3) {
    L_.push({ rotulo: 'Reverenciar', nome: 'Capivara', x: e.x, y: e.y + .7, z: e.z, raio: 3, prio: 1, usa: () => Historia.conversa(null,
    { inicio: 'a', nos: { a: { quem: 'narrador',
    fala: 'Uma capivara, uma laranja na cabeça, os olhos semicerrados. Ela ocupa a melhor pedra da fonte com a naturalidade de um governo.', vai: 'b' },
    b: { quem: 'pip', expr: 'surpreso', fala: 'Ela está esperando uma oferenda. Não me pergunte como eu sei. Eu SEI.', vai: 'c' },
    c: sim('Três maçãs. Combinado, excelência.', 'w6_capivara', e) } }) }); break; }
  return L_;
};
})();
