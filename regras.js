// Lembretes e stratagems da app de mesa, por passo do turno.
// Fonte: core rules oficiais v1.7 (https://40k-rules.warhammer-community.com, consultadas
// a 2026-12-28) e as fichas de cada unidade. Resumos por palavras nossas.
// Não acrescentar nada aqui sem confirmar na fonte.

const LEMBRETES = {
  "cmd-start": [],
  "cmd-shock": ["Battle-shocked: não conta para objetivos, não faz ações e não pode ser alvo dos teus stratagems."],
  "cmd-abil": [],
  "cmd-end": ["Vejam a carta da missão: pode haver pontos ou cartas no fim da Command phase."],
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
  { ds: "Neurolictor", step: "shoot", side: "x", text: "Lone Operative e Stealth: só pode ser alvo a 12\" e tem sempre cobertura." },
  { ds: "Von Ryan's Leapers", step: "shoot", side: "o", text: "Stealth: têm sempre cobertura." },
  { ds: "Psychophage", step: "shoot", side: "a", text: "Bio-stimulus: escolhe um inimigo atingido. Até ao fim do turno, +1 AP nos ataques melee Tyranids contra ele." },
  { ds: "Psychophage", step: "fight", side: "x", text: "Feeding Frenzy: +1 a acertar se o alvo já perdeu modelos; +1 a ferir se está abaixo de metade. Usa os ajustes." },
  { ds: "Eradicator Squad with Heavy Bolters", step: "shoot", side: "a", text: "Overlapping Destruction: escolhe um só inimigo; os Heavy bolters contra ele têm [BLAST 1]." },
  { ds: "Winged Tyranid Prime", step: "fight", side: "x", text: "Death Blow: se morrer antes de lutar, rola 1D6. Com 4+ ainda luta antes de sair." },
  { ds: "Neurogaunts", step: "cmd-shock", side: "a", text: "Neurocytes: a 6\" de outra unidade SYNAPSE, também contam como SYNAPSE." },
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
