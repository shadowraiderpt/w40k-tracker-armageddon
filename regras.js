// Lembretes e stratagems da app de mesa, por passo do turno.
// Fonte: core rules oficiais v1.7 (https://40k-rules.warhammer-community.com, consultadas
// a 2026-12-28) e as fichas de cada unidade. Resumos por palavras nossas.
// Não acrescentar nada aqui sem confirmar na fonte.

const LEMBRETES = {
  "cmd-start": [],
  "cmd-shock": ["Battle-shocked: não conta para objetivos, não faz ações e não pode ser alvo dos teus stratagems."],
  "cmd-abil": [],
  "cmd-end": ["Unidades battle-shocked não contam para controlar objetivos."],
  "move": [
    "Cada modelo acaba a 2\" de outro da unidade e a 9\" de todos os outros.",
    "Unidade engaged: ou fica, ou recua (fall back).",
  ],
  "reserves": [
    "Entram até 6\" da borda da mesa e a mais de 8\" dos inimigos. Com Deep Strike, em qualquer sítio a mais de 8\".",
    "Antes da ronda 3 não podem entrar na zona do adversário. No fim da ronda 3, as que não entraram são destruídas.",
  ],
  "move-end": [],
  "move-react": [],
  "shoot-start": [],
  "shoot": [
    "Cobertura: BS pior em 1. Plunging fire: BS melhor em 1.",
    "Hidden: em terreno, sem ter disparado neste turno nem no anterior, só é visível a 15\".",
    "Lone Operative: só pode ser alvo a 12\" ou menos.",
  ],
  "charge": [
    "Para declarar: a 12\" ou menos de um inimigo, sem estar engaged.",
    "Tens de acabar engaged com todos os alvos que escolheres, e com mais ninguém.",
  ],
  "charge-react": [],
  "pile": ["Pile-in: até 3\", cada modelo mais perto do inimigo mais próximo. Quem está encostado não se mexe."],
  "fight": ["Cada modelo luta com uma arma. As [EXTRA ATTACKS] somam-se."],
  "consol": ["Consolidar: até 3\", para o inimigo mais próximo ou para um objetivo.", "Se ficas engaged com alguém que ainda não lutou, essa unidade luta já."],
  "turn-end": ["Coerência: quem não estiver em coerência perde modelos até estar."],
};

// side: "a" = jogador ativo, "o" = adversário, "x" = os dois.
const LEMBRETES_UNIDADE = [
  { ds: "Ancient", step: "move-end", side: "a", text: "Raise the Banner: se a unidade controla um objetivo, ele fica secured." },
  { ds: "Gretchin", step: "move-end", side: "a", text: "Thievin' Scavengers: se a unidade controla um objetivo, ele fica secured." },
  { ds: "Ancient", step: "turn-end", side: "x", text: "Honour of the Company: +1 OC a cada modelo da unidade." },
  { ds: "Ripper Swarms", step: "turn-end", side: "x", text: "Chitinous Horrors: os inimigos engaged com esta unidade contam metade do OC." },
  { ds: "Intercessor Squad", step: "shoot", side: "a", text: "Tactical Mainstay: pode fazer uma ação e disparar na mesma, mesmo engaged ou battle-shocked." },
  { ds: "Boyz", step: "shoot", side: "a", text: "Never Too Busy to Fight: podem começar uma ação mesmo engaged." },
  { ds: "Wartrakks", step: "shoot", side: "x", text: "Lone Operative enquanto estiverem a 3\" de outra unidade SPEED FREEKS amiga." },
  { ds: "Trukk", step: "move", side: "a", text: "Leva até 12 modelos de infantaria. Se mexer antes de eles saírem, já não fazem charge neste turno." },
  { ds: "Trukk", step: "move-react", side: "o", text: "Pilin' Out: se um inimigo acabou um move a 8\" do Trukk, quem vai lá dentro pode sair até 3\"." },
  { ds: "Nazdreg", step: "move-react", side: "o", text: "Supreme Kunnin': se um inimigo acabou um move a 8\" e o Nazdreg não está engaged, pode andar até D6\" (5\" se estiver riled up)." },
  { ds: "Trukk", step: "shoot", side: "a", text: "Firing Deck: ao disparar, soma uma arma de tiro de cada modelo que vai lá dentro. Essas unidades já não disparam neste turno." },
  { ds: "Mek Gunz", step: "shoot", side: "a", text: "Madcap Artillery: escolhe um inimigo atingido. Com a Smasha Gun, tem -2\" de Move até ao teu próximo turno. Os outros canhões têm outro efeito: vê a ficha." },
  { ds: "Neurolictor", step: "shoot", side: "x", text: "Lone Operative e Stealth: só pode ser alvo a 12\" e tem sempre cobertura." },
  { ds: "Von Ryan's Leapers", step: "shoot", side: "o", text: "Stealth: têm sempre cobertura." },
  { ds: "Psychophage", step: "shoot", side: "a", text: "Bio-stimulus: escolhe um inimigo atingido. Até ao fim do turno, +1 AP nos ataques melee Tyranids contra ele." },
  { ds: "Psychophage", step: "fight", side: "x", text: "Feeding Frenzy: +1 a acertar se o alvo já perdeu modelos; +1 a ferir se está abaixo de metade. Usa os ajustes." },
  { ds: "Eradicator Squad with Heavy Bolters", step: "shoot", side: "a", text: "Overlapping Destruction: escolhe um só inimigo; os Heavy bolters contra ele têm [BLAST 1]." },
  { ds: "Winged Tyranid Prime", step: "fight", side: "x", text: "Death Blow: se morrer antes de lutar, rola 1D6. Com 4+ ainda luta antes de sair." },
  { ds: "Neurogaunts", step: "cmd-shock", side: "a", text: "Neurocytes: a 6\" de outra unidade SYNAPSE, também contam como SYNAPSE." },
  { ds: "Land Raider Redeemer", step: "move", side: "a", text: "Assault Ramp: depois de um move normal, quem vai lá dentro pode sair logo e ainda fazer charge." },
  { ds: "Eliminator Squad", step: "shoot", side: "o", text: "Stealth: têm sempre cobertura. Escondidos em terreno, só se veem a 12\"." },
  { ds: "Eliminator Squad", step: "setup", side: "x", text: "Infiltrators: podem começar fora da tua zona, a mais de 8\" da zona inimiga e dos inimigos." },
  { ds: "Neurolictor", step: "setup", side: "x", text: "Infiltrators: pode começar fora da tua zona, a mais de 8\" da zona inimiga e dos inimigos." },
  { ds: "Von Ryan's Leapers", step: "setup", side: "x", text: "Infiltrators: podem começar fora da tua zona, a mais de 8\" da zona inimiga e dos inimigos." },
];

const DOUTRINAS = {
  "Assault": "Avançar não impede o charge.",
  "Devastator": "As armas de tiro têm [ASSAULT]: podem disparar depois de avançar.",
  "Tactical": "Recuar não impede disparar nem fazer charge.",
};

// Stratagems do core (15). steps: onde se podem usar; who: "a" ativo, "o" adversário, "x" os dois.
const ESTRATAGEMAS = [
  { name: "Command Re-roll", cost: 1, who: "x", steps: null, when: "Logo a seguir a um roll teu.", effect: "Repete um dado: advance, hit, wound, dano, save, hazard ou número de ataques. No charge repetem-se os dois." },
  { name: "Insane Bravery", cost: 1, who: "a", steps: ["cmd-shock"], when: "Antes do teu battle-shock. 1 vez por batalha.", effect: "O teste passa sem rolar. Não vale para uma unidade que já está battle-shocked." },
  { name: "Fire Overwatch", cost: 1, who: "o", steps: ["move-react"], when: "No fim da Movement phase do adversário.", effect: "Uma unidade tua, não engaged, dispara a um alvo visível até 24\". Só acerta com 6." },
  { name: "Rapid Ingress", cost: 1, who: "o", steps: ["move-react"], when: "No fim da Movement phase do adversário. Não na ronda 1.", effect: "Uma unidade tua entra da reserva agora." },
  { name: "Smokescreen", cost: 1, who: "o", steps: ["shoot-start"], when: "No início da Shooting phase do adversário.", effect: "Uma unidade SMOKE tua, e quem estiver tapado por ela, tem cobertura nesta fase." },
  { name: "Explosives", cost: 1, who: "a", steps: ["shoot"], when: "Na tua Shooting phase.", effect: "Unidade EXPLOSIVES que não avançou nem está engaged: rola 6D6 contra um inimigo visível a 8\". Cada 4+ é 1 mortal wound." },
  { name: "Crushing Impact", cost: 1, who: "a", steps: ["charge"], when: "Logo a seguir ao charge de um MONSTER ou VEHICLE teu.", effect: "Rola tantos D6 como a Toughness. Cada 5+ é 1 mortal wound no inimigo (máximo 6); cada 1 é 1 mortal wound em ti." },
  { name: "Heroic Intervention", cost: 1, who: "o", steps: ["charge-react"], when: "No fim da Charge phase do adversário.", effect: "Uma unidade tua, não engaged e a 12\" de um inimigo, faz charge a quem fez charge agora. Por mais 1 CP: a qualquer inimigo a 6\"." },
  { name: "Epic Challenge", cost: 1, who: "x", steps: ["fight"], when: "Quando uma unidade tua com CHARACTER é escolhida para lutar.", effect: "Um CHARACTER ganha [PRECISION] no combate, até ao fim da fase." },
  { name: "Counteroffensive", cost: 2, who: "o", steps: ["fight"], when: "Na Fight phase do adversário, logo depois de uma unidade dele lutar.", effect: "Uma unidade tua ganha Fights First e é a próxima que escolhes para lutar." },
];

// Níveis de aprendizagem: cada um junta stratagems e secundárias ao anterior.
const NIVEIS = [
  { n: 1, text: "Take and Hold e 1 carta secundária por turno. Cada um joga com as 5 mais simples, uma para cada ronda: No Prisoners, Overwhelming Force, Secure No Man's Land, Behind Enemy Lines e Assassination. 6 stratagems." },
  { n: 2, text: "2 cartas por turno, de 10. Juntem Centre Ground, Engage on All Fronts, Defend Stronghold, Forward Position e Bring It Down. Os mesmos 6 stratagems." },
  { n: 3, text: "2 cartas por turno, do baralho inteiro. Todos os stratagems base." },
  { n: 4, text: "Igual ao 3, mais os stratagems do detachment." },
];
const NIVEL_STRAT = { "Command Re-roll": 1, "Fire Overwatch": 1, "Counteroffensive": 1, "Insane Bravery": 1, "Smokescreen": 1, "Heroic Intervention": 1 }; // os outros: 3

// Missão primária: Battlefield Dominance (Take and Hold contra Take and Hold), Mission Deck 2026-27.
// Máximos: 15 por ronda e 45 por jogo, tanto na primária como nas secundárias.
const PRIMARIA = [
  "Rondas 1 e 2, no fim do teu turno: 2 VP se controlas mais objetivos do que o adversário.",
  "Da ronda 2 à 4, no fim da tua Command phase: 3 VP por cada objetivo teu. Se um deles é o de tua casa, cada um dos outros vale mais 2.",
  "Na ronda 5 essa conta faz-se no fim do teu turno.",
];

// Secundárias Tactical escolhidas por serem fáceis de perceber (Mission Deck 2026-27, consultado a
// 2026-12-28 em wahapedia.ru). when: "x" fim de qualquer turno, "a" fim do teu, "o" fim do turno do
// adversário. As cartas tiram-se do baralho deles; uma que não esteja aqui marca-se como "Outra carta".
const SECUNDARIAS = [
  { name: "No Prisoners", lvl: 1, when: "x", text: "Destrói unidades inimigas neste turno.", vp: [["1 unidade", 2], ["2 unidades", 4], ["3 ou mais", 5]] },
  { name: "Overwhelming Force", lvl: 1, when: "x", text: "Destrói unidades inimigas que começaram o turno num objetivo.", vp: [["1 unidade", 3], ["2 ou mais", 5]] },
  { name: "Secure No Man's Land", lvl: 1, when: "a", text: "Controla 2 ou mais objetivos fora das zonas de deployment. O de tua casa não conta.", vp: [["Consegui", 5]] },
  { name: "Behind Enemy Lines", lvl: 1, when: "a", text: "Tem unidades inteiras dentro da zona de deployment do adversário. As battle-shocked não contam.", vp: [["1 unidade", 3], ["2 ou mais", 5]] },
  { name: "Assassination", lvl: 1, when: "x", text: "Destrói um CHARACTER inimigo neste turno, ou tem-nos todos destruídos.", vp: [["Consegui", 5]] },
  { name: "Centre Ground", lvl: 2, when: "a", text: "Tem uma unidade a 3\" do centro da mesa, sem inimigos perto. As battle-shocked não contam.", vp: [["Nenhum inimigo a 3\"", 3], ["Nenhum inimigo a 6\"", 5]] },
  { name: "Engage on All Fronts", lvl: 2, when: "a", text: "Divide a mesa em 4 quartos. Tem uma unidade inteira em cada um, a mais de 6\" do centro. As battle-shocked não contam.", vp: [["Em 3 quartos", 3], ["Nos 4 quartos", 5]] },
  { name: "Defend Stronghold", lvl: 2, when: "o", text: "Controla o objetivo de tua casa no fim do turno do adversário.", vp: [["Controlo", 3], ["E sem inimigos na minha zona", 5]] },
  { name: "Forward Position", lvl: 2, when: "a", text: "Controla o objetivo de casa do adversário, ou todos os de expansão.", vp: [["Consegui", 5]] },
  { name: "Bring It Down", lvl: 2, when: "x", text: "Destrói um modelo inimigo com W 10 ou mais neste turno.", vp: [["Consegui", 5]] },
];

// Exércitos prontos, só com as miniaturas que eles têm (BOX_LIMITS). Cada tamanho tem pontos
// quase iguais nas três fações e um Warlord que dá +1 CP por ronda. Unidade: [nome, quantos, leader,
// support]; a primeira leva o Warlord. Os testes confirmam os pontos: ao mudar as fichas, rever aqui.
// Equilibrados com tools/simular.js a 30/12/2026. Mudar uma lista obriga a correr as simulações outra vez.
const EXERCITOS = [
  { size: "Pequeno", faction: "Space Marines", text: "O Redemptor Dreadnought vai à frente e a infantaria dispara.", units: [
    ["Intercessor Squad", 5, "Captain with Relic Shield"], ["Intercessor Squad", 5], ["Eradicator Squad with Heavy Bolters", 3], ["Eliminator Squad", 3], ["Redemptor Dreadnought", 1]] },
  { size: "Pequeno", faction: "Orks", text: "O Trukk leva o Warboss e os Boyz dele até ao combate. Os Gretchin guardam a casa.", units: [
    ["Boyz", 10, "Warboss", "Bannernob"], ["Boyz", 10, null, "Weirdboy"], ["Gretchin", 10], ["Trukk", 1], ["Wartrakks", 1], ["Mek Gunz", 1]] },
  { size: "Pequeno", faction: "Tyranids", text: "As Gargoyles voam com o líder delas e dois monstros vão à frente. Os Neurogaunts guardam a casa.", units: [
    ["Neurogaunts", 11, "Neurotyrant"], ["Gargoyles", 10, "Winged Tyranid Prime"], ["Von Ryan's Leapers", 3], ["Haruspex", 1], ["Psychophage", 1]] },
  { size: "Médio", kind: "muitas unidades", faction: "Space Marines", text: "Sem o Land Raider. Dois esquadrões com líder, o Land Speeder e o Redemptor Dreadnought.", units: [
    ["Intercessor Squad", 5, "Captain with Relic Shield"], ["Intercessor Squad", 5, "Librarian"], ["Eradicator Squad with Heavy Bolters", 3], ["Eliminator Squad", 3], ["Land Speeder", 1], ["Redemptor Dreadnought", 1]] },
  { size: "Médio", kind: "peça cara", faction: "Space Marines", text: "O Land Raider Redeemer (260 pontos) leva lá dentro os dois esquadrões de Intercessors.", units: [
    ["Intercessor Squad", 5, "Captain with Relic Shield", "Ancient"], ["Intercessor Squad", 5], ["Eliminator Squad", 3], ["Redemptor Dreadnought", 1], ["Land Raider Redeemer", 1]] },
  { size: "Médio", kind: "muitas unidades", faction: "Orks", text: "Nove unidades baratas: Boyz, Gretchin, Wartrakks, Mek Gunz e o Trukk.", units: [
    ["Boyz", 10, "Warboss", "Weirdboy"], ["Boyz", 10, null, "Bannernob"], ["Gretchin", 10], ["Gretchin", 10], ["Trukk", 1], ["Wartrakks", 1], ["Wartrakks", 1], ["Mek Gunz", 1], ["Mek Gunz", 1]] },
  { size: "Médio", kind: "peça cara", faction: "Orks", text: "O Nazdreg (175 pontos) manda, com o Big Mek Dakkarig (165) a disparar.", units: [
    ["Nazdreg", 1], ["Boyz", 10, null, "Bigboss"], ["Boyz", 10, null, "Painboy"], ["Gretchin", 10], ["Trukk", 1], ["Mek Gunz", 1], ["Big Mek Dakkarig", 1]] },
  { size: "Médio", kind: "muitas unidades", faction: "Tyranids", text: "Nove unidades para encher a mesa e os objetivos, com dois monstros dos mais baratos.", units: [
    ["Neurogaunts", 11, "Neurotyrant"], ["Gargoyles", 10, "Winged Tyranid Prime"], ["Termagants", 10], ["Termagants", 10], ["Von Ryan's Leapers", 3], ["Barbgaunts", 5], ["Ripper Swarms", 2], ["Psychophage", 1], ["Screamer-Killer", 1]] },
  { size: "Médio", kind: "peça cara", faction: "Tyranids", text: "O Exocrine (145 pontos) dispara de longe, o Haruspex (125) vai à frente e o Neurolictor infiltra-se.", units: [
    ["Neurogaunts", 11, "Neurotyrant"], ["Gargoyles", 10, "Winged Tyranid Prime"], ["Termagants", 10], ["Von Ryan's Leapers", 3], ["Neurolictor", 1], ["Exocrine", 1], ["Haruspex", 1]] },
  { size: "Grande", faction: "Space Marines", text: "O Land Raider leva os Intercessors, e o Chaplain voa com os Vanguard.", units: [
    ["Intercessor Squad", 5, "Captain with Relic Shield"], ["Intercessor Squad", 5], ["Vanguard Veteran Squad with Jump Packs", 5, "Chaplain with Jump Pack"], ["Eradicator Squad with Heavy Bolters", 3], ["Redemptor Dreadnought", 1], ["Land Raider Redeemer", 1]] },
  { size: "Grande", faction: "Orks", text: "O Warboss no Trukk, com o Nazdreg, o Big Mek Dakkarig e os dois Wartrakks.", units: [
    ["Boyz", 10, "Warboss", "Painboy"], ["Boyz", 10, null, "Bannernob"], ["Gretchin", 10], ["Gretchin", 10], ["Trukk", 1], ["Wartrakks", 1], ["Wartrakks", 1], ["Big Mek Dakkarig", 1], ["Nazdreg", 1]] },
  { size: "Grande", faction: "Tyranids", text: "Três monstros, o Neurolictor infiltrado e muitos bichos pequenos para os objetivos.", units: [
    ["Neurogaunts", 11, "Neurotyrant"], ["Gargoyles", 10, "Winged Tyranid Prime"], ["Termagants", 10], ["Termagants", 10], ["Von Ryan's Leapers", 3], ["Barbgaunts", 5], ["Neurolictor", 1], ["Screamer-Killer", 1], ["Exocrine", 1], ["Haruspex", 1]] },
];

// Ajuda do botão "?": o que é o passo e o que se toca na app. Um texto por passo de STEPS.
const COMO_FUNCIONA = [
  ["A ideia", "Vocês mexem as miniaturas e lançam os dados na mesa. A app diz o que fazer a seguir, faz as contas e guarda tudo."],
  ["O botão vermelho", "Em baixo à direita. Diz qual é o passo seguinte. Se faltar alguma coisa, a app avisa, mas nunca te impede de avançar."],
  ["Armas montadas", "Ao preparar o jogo, diz uma vez o que cada miniatura tem. Vem marcado só o que é de base. No jogo aparecem só essas armas, e o tablet lembra-se para a próxima. A meio do jogo, toca na unidade para mudar."],
  ["As cores das armas", "Armas da mesma cor: é uma ou outra. As cinzentas usam-se também, se a miniatura as tiver."],
  ["O que está bloqueado", "Se uma unidade não pode disparar ou fazer charge, a app não deixa e diz porquê. Se o que está marcado é que está errado, toca em \"Está mal marcado?\" para corrigir. No nível 4 só avisa, porque o detachment pode abrir exceções."],
  ["Enganaste-te?", "Toca em Desfazer, em baixo à esquerda, as vezes que precisares."],
  ["Os lados", "Cada jogador tem uma coluna. Toca no nome ou numa unidade para veres a ficha e corrigires modelos vivos ou wounds. Toca nos números para corrigires VP e CP."],
  ["O nome no topo", "Quem aparece ao lado do título é quem decide ou joga nesse passo. Às vezes é o adversário."],
  ["Não sabes o que fazer?", "Toca no ? ao lado do título. Explica o passo em que estás."],
];
const AJUDA_PREPARAR = [
  "Exército pronto: escolhe um para cada lado, os dois do mesmo tamanho. É o mais rápido.",
  "Adicionar unidade: para montares o teu exército. Os líderes escolhem-se aqui, dentro da unidade.",
  "Warlord: é o general, um por jogador. Se for o Captain, o Warboss, o Nazdreg ou o Neurotyrant, dá +1 CP por ronda. Nos exércitos prontos já vem escolhido.",
  "Pôr na reserva: a unidade começa fora da mesa e entra mais tarde. Se não a queres usar, deixa estar.",
  "Nível: quantos stratagems e missões aparecem. Comecem no 1.",
  "No fim, em baixo, toca em quem joga primeiro.",
];
const AJUDA = {
  "cmd-start": ["A app já somou +1 CP aos dois.", "Tira a carta secundária do teu baralho e toca aqui no nome dela. Joga-se virada para cima: o adversário pode vê-la.", "Se aparecer um poder do exército, como as Combat Doctrines ou o Waaagh!, decide se o usas agora.", "Depois segue em frente."],
  "cmd-shock": ["As unidades que perderam metade ou mais têm de provar que aguentam.", "Lança 2 dados, soma e toca no resultado.", "Se falhar, fica battle-shocked: não conta para objetivos."],
  "cmd-abil": ["Poderes que só se usam nesta fase, como a cura do Painboy.", "Usa os que quiseres e segue."],
  "cmd-end": ["Aqui contam-se os pontos dos objetivos.", "Conta quantos controlas, com o de tua casa, e toca no número.", "Um objetivo é de quem lá tem mais OC somado."],
  "move": ["Move as miniaturas na mesa. Depois toca na unidade e diz o que ela fez.", "Parada: não se mexeu. Move: andou até ao número da ficha.", "Avança: lanças um dado e andas mais, mas em regra não faz charge e só dispara armas [ASSAULT].", "Se já está em combate: ou fica, ou recua. A fuga desesperada pode custar-lhe modelos.", "Marcar isto é importante: é assim que a app sabe quem pode disparar e fazer charge."],
  "reserves": ["Unidades que começaram fora da mesa podem entrar agora.", "Põe-nas na mesa e toca nelas. Se não quiseres, segue."],
  "move-end": ["Um lembrete de um poder desta unidade. Vê se se aplica e segue."],
  "move-react": ["O adversário pode responder ao teu movimento. Pergunta-lhe.", "Fire Overwatch: por 1 CP, uma unidade dele dispara já, mas só acerta com 6.", "Se não quiser, segue."],
  "shoot-start": ["O adversário pode proteger uma unidade com fumo, por CP. Pergunta-lhe e segue."],
  "shoot": ["Toca na unidade que dispara, depois na arma e no alvo.", "A app diz quantos dados lançar e que número é preciso. Tu tocas em quantos acertaram e em quantos feriram.", "No save, quem lança é o dono do alvo. Toca em quantos se salvaram.", "Com várias armas, a app pergunta se queres atacar com outra antes de terminar a unidade.", "Quem não dispara não precisa de ser marcado: segue."],
  "charge": ["Só pode fazer charge quem está a 12\" ou menos de um inimigo.", "Toca na unidade, lança 2 dados, soma e toca no resultado.", "Escolhe os inimigos que alcança e diz se chegou ou não.", "Quem chega luta primeiro."],
  "charge-react": ["O adversário pode fazer charge com uma unidade dele, por CP. Pergunta-lhe e segue."],
  "pile": ["Antes de lutar, quem está em combate aproxima-se até 3\".", "Confirma a lista de quem está em combate com quem. A app não vê a mesa, por isso corrige aqui.", "Juntar duas unidades: ficaram em combate. Separar: já não estão."],
  "fight": ["Lutam os dois jogadores, um de cada vez. A app diz de quem é a vez.", "Toca na unidade, na arma e no alvo. É igual a disparar.", "Faixa amarela: é o contra-ataque. A unidade atacada bate de volta."],
  "consol": ["Quem lutou mexe-se até 3\", para o inimigo mais próximo ou para um objetivo.", "Se com isso alguém entrou em combate, junta as duas unidades aqui."],
  "turn-end": ["Marca os pontos que a app pedir. Nem todas as rondas pedem.", "Cumpriste a missão secundária? Toca nos pontos que fizeste.", "Depois é a vez do outro jogador."],
};
// Palavras entre [ ] das armas (core rules 24). X é o número que vem na arma.
const PALAVRAS_ARMA = {
  "RAPID FIRE": "A metade do alcance ou menos, mais X ataque por arma. Num alcance de 24\", é até 12\".",
  "HEAVY": "+1 para acertar se a unidade andou 3\" ou menos neste turno, não está em combate e não entrou na mesa neste turno.",
  "ASSAULT": "Pode disparar mesmo depois de avançar.",
  "BLAST": "Mais X ataque por cada 5 modelos do alvo. Boa contra grupos grandes. Não pode ter como alvo quem está em combate.",
  "CLOSE-QUARTERS": "Arma curta, como uma pistola. É a única que dispara quando a unidade está em combate. Fora disso, cada modelo escolhe: ou dispara esta, ou as outras.",
  "CLEAVE": "Mais X ataque por cada 5 modelos do alvo, se atacar só essa unidade.",
  "MELTA": "A metade do alcance ou menos, mais X de dano.",
  "TORRENT": "Acerta sempre. Não se lança para acertar.",
  "HAZARDOUS": "No fim do ataque, lança 1 dado por cada arma destas. Com 1 ou 2, a tua própria unidade sofre dano.",
  "DEVASTATING WOUNDS": "Cada 6 ao ferir passa sem save.",
  "LETHAL HITS": "Cada 6 ao acertar fere logo, sem lançar.",
  "SUSTAINED HITS": "Cada 6 ao acertar dá mais X acertos.",
  "TWIN-LINKED": "Podes repetir os dados que não feriram.",
  "PRECISION": "Podes acertar no CHARACTER que está dentro da unidade.",
  "PSYCHIC": "Um ataque psíquico. Pode ignorar o que lhe piora o acertar.",
  "IGNORES COVER": "O alvo não ganha nada por estar tapado.",
  "EXTRA ATTACKS": "Ataca com esta e também com a arma principal.",
  "ANTI": "Contra esse tipo de alvo, o número indicado ou mais fere sempre.",
  "LANCE": "+1 para ferir se a unidade fez charge neste turno.",
  "ONE SHOT": "Só se dispara 1 vez por batalha.",
  "INDIRECT FIRE": "Pode disparar a um alvo que não vê, mas acerta pior.",
};
const PALAVRAS = [
  ["VP", "pontos de vitória. Ganha quem tiver mais no fim."], ["CP", "moedas para pagar stratagems."], ["Stratagem", "um truque que se paga com CP."],
  ["M", "quanto anda."], ["T", "resistência."], ["SV", "o número para se salvar."], ["W", "vidas de cada modelo."], ["LD", "o número para passar o battle-shock."], ["OC", "quanto cada modelo conta num objetivo."],
  ["A", "ataques de cada modelo."], ["BS e WS", "o número para acertar, a disparar e em combate."], ["S", "força da arma."], ["AP", "quanto a arma piora o save do alvo."], ["D", "vidas que tira cada ferida."],
  ["Engaged", "em combate, colado a um inimigo."], ["Battle-shocked", "em pânico: não conta para objetivos."], ["Cobertura", "protegido pelo terreno: mais difícil de acertar."],
];

// Armas montadas (30/12/2026, equipamento de base e opções confirmados na Wahapedia 11ª). Por unidade, uma lista de escolhas:
//   one: só uma (a primeira é a de base); any: as que houver (base: as que vêm marcadas); n: quantos modelos a têm.
// Cada opção é [texto, armas da ficha que ela traz, pontos a mais]. O que não for escolhido não aparece no jogo.
const EQUIPAMENTO = {
  "Land Raider Redeemer": [{ t: "O que tem a mais", any: [["Multi-melta", ["Multi-melta"]], ["Storm bolter", ["Storm bolter"]], ["Hunter-killer missile", ["Hunter-killer missile"]]] }],
  "Redemptor Dreadnought": [
    { t: "Arma principal, num braço", one: [["Heavy onslaught gatling cannon", ["Heavy onslaught gatling cannon"]], ["Macro plasma incinerator", ["Macro plasma incinerator - standard", "Macro plasma incinerator - supercharge"], 10]] },
    { t: "Arma pequena, no punho", one: [["Heavy flamer", ["Heavy flamer"]], ["Onslaught gatling cannon", ["Onslaught gatling cannon"]]] },
    { t: "Armas do corpo", one: [["Fragstorm grenade launchers", ["Fragstorm grenade launchers"]], ["Storm bolters", ["Storm bolters"]]] },
    { t: "O que tem a mais", any: [["Icarus rocket pod", ["Icarus rocket pod"]]] }],
  "Eliminator Squad": [
    { t: "Sargento", any: [["Instigator bolt carbine", ["Instigator bolt carbine"]]] },
    { t: "Quantos têm Las fusil, em vez da Bolt sniper rifle", n: "Las fusil", swap: "Bolt sniper rifle", also: "Instigator bolt carbine", pts: 5 }],
  "Land Speeder": [{ t: "Arma da frente", one: [["Onslaught gatling cannon", ["Onslaught gatling cannon"]], ["Pyrecannon", ["Pyrecannon"]]] }],
  "Ancient": [{ t: "Na mão", one: [["Bolt rifle", ["Bolt rifle - focused", "Bolt rifle - saturation"]], ["Power weapon", ["Power weapon"]]] }],
  "Intercessor Squad": [
    { t: "Sargento, no combate", one: [["Knives and fists", []], ["Chainsword", ["Chainsword"]], ["Power fist", ["Power fist"]]] },
    { t: "O que o esquadrão tem a mais", any: [["Grenade launcher", ["Grenade launcher - frag", "Grenade launcher - krak"]]] }],
  "Warboss": [
    { t: "Arma de tiro", one: [["Kustom shoota", ["Kustom shoota"]], ["Kombi-rokkit", ["Kombi-rokkit - Busta Rokkit", "Kombi-rokkit - Shoota"]], ["Kombi-skorcha", ["Kombi-skorcha - Shoota", "Kombi-skorcha - Skorcha"]]] },
    { t: "Arma de combate", one: [["Kustom choppa", ["Kustom choppa"]], ["Power klaw", ["Power klaw"]]] }],
  "Boyz": [{ t: "O Nob", one: [["Kustom choppa e Kombi-skorcha", ["Kustom choppa", "Kombi-skorcha - Shoota", "Kombi-skorcha - Skorcha"]], ["Power klaw e Kombi-skorcha", ["Power klaw", "Kombi-skorcha - Shoota", "Kombi-skorcha - Skorcha"]], ["Big choppa, sem Kombi-skorcha", ["Big choppa"]]] }],
  "Mek Gunz": [{ t: "Canhões que as miniaturas têm", base: ["Smasha Gun"], any: [["Smasha Gun", ["Smasha Gun"]], ["Bubblechukka", ["Bubblechukka"]], ["Kustom Mega-kannon", ["Kustom Mega-kannon"]], ["Traktor Kannon", ["Traktor Kannon"]]] }],
  "Trukk": [
    { t: "Arma de tiro", one: [["Dual Big Shoota", ["Dual Big Shoota"]], ["Rokkit Launcha", ["Rokkit Launcha - Blasta", "Rokkit Launcha - Busta"]]] },
    { t: "Extra de combate", one: [["Nenhum", []], ["Grabbin' Klaw", ["Grabbin' Klaw"]], ["Buzzsaw", ["Buzzsaw"]]] }],
};
