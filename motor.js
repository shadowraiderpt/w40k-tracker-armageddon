// motor.js — dados, cálculos e ciclo de ataque, partilhados pela app clássica
// (index.html) e pela app de mesa (mesa.html). O arranque fica em cada página.
// ===========================================================================
// DEMO ISOLADA — Setup + Ciclo de Ataque (Shooting Phase)
// Vanilla JS (sem dependências externas) para pré-visualizar estas duas
// peças antes de construir a app completa em React + Vite.
// Faltam de propósito: Command/Movement/Charge/Fight, Command Points,
// log de pontuação, localStorage, PWA e input por voz.
// ===========================================================================

// ---------------------------------------------------------------------------
// Dados brutos das 17 datasheets do Armageddon (armageddon_units.json colado
// diretamente para esta demo correr sem servidor / fetch).
// ---------------------------------------------------------------------------
const RAW_UNITS = {
  space_marines: [
    {"name":"Captain with Relic Shield","points":90,"source":"Wahapedia 11ª (codex SM out. 2026)","verifiedAt":"2026-12-28","pointsSource":"MFM v1.7, consultado 2026-12-28","keywords":["INFANTRY","CHARACTER","EXPLOSIVES","IMPERIUM","TACTICUS","CAPTAIN"],"stats":{"M":"6\"","T":5,"SV":"3+","InvSV":"4+","W":6,"LD":"6+","OC":1},
      "note":"Ficha 'Captain' com o Relic Shield: o W 6 já inclui o +1 do escudo — não somar outra vez",
      "warlordCp":"Transhuman Strategist",
      "ranged_weapons":[{"name":"Heavy bolt pistol","keywords":["CLOSE-QUARTERS"],"range":"18\"","A":1,"BS":"2+","S":5,"AP":-1,"D":1}],
      "melee_weapons":[{"name":"Master-crafted power weapon","range":"Melee","A":6,"WS":"2+","S":6,"AP":-2,"D":2}],
      "abilities":["Finest Hour: 1x por batalha, ao ser selecionada para lutar, os ataques melee DESTE modelo têm +3 Attacks e [DEVASTATING WOUNDS]",
        "Strategic Acumen: na tua Command phase, escolhe 1 combat doctrine só para esta unidade, até à tua próxima Command phase (não gasta a do exército)"],
      "onceAbilities":[
        {"text":"Finest Hour: os ataques melee deste modelo têm +3 Attacks e [DEVASTATING WOUNDS] nesta ativação.", "scope":"battle", "kind":"combat", "effect":"finestHour", "value":3}
      ],
      "defaultCount":1, "leader_for":["Intercessor Squad"]},
    {"name":"Librarian","points":75,"source":"Wahapedia 11ª (codex SM out. 2026)","verifiedAt":"2026-12-28","pointsSource":"MFM v1.7, consultado 2026-12-28","keywords":["INFANTRY","CHARACTER","PSYKER","EXPLOSIVES","TACTICUS"],
      "abilities":["Psychic Hood: Feel No Pain 4+ vs ataques psíquicos (todos os modelos da unidade)",
        "Force Dome (psíquica, 1 por ronda de batalha): na tua Movement phase rola 1D6 — com 1 a unidade fica battle-shocked; a unidade tem InvSv 4+ até ao início do teu próximo turno",
        "Veil of Time (psíquica, 1 por ronda de batalha): ao avançar rola 1D6 — com 1 a unidade fica battle-shocked; o advance roll passa a 6"],
      "fnpCondition":{"type":"weapon_keyword","keyword":"PSYCHIC"},
      "fnpScope":"unit",
      "psychicInv":{"name":"Force Dome","value":4},
      "stats":{"M":"6\"","T":5,"SV":"3+","W":4,"LD":"6+","OC":1},
      "ranged_weapons":[
        {"name":"Bolt pistol","keywords":["CLOSE-QUARTERS"],"range":"12\"","A":1,"BS":"3+","S":5,"AP":-1,"D":1},
        {"name":"Smite - witchfire","profileOf":"Smite","keywords":["PSYCHIC"],"range":"24\"","A":"D6","BS":"3+","S":6,"AP":-1,"D":2},
        {"name":"Smite - focused witchfire","profileOf":"Smite","keywords":["DEVASTATING WOUNDS","HAZARDOUS","PSYCHIC"],"range":"24\"","A":"D3+3","BS":"3+","S":6,"AP":-2,"D":2}
      ],
      "melee_weapons":[{"name":"Force weapon","keywords":["PSYCHIC"],"range":"Melee","A":4,"WS":"3+","S":6,"AP":-2,"D":2}],
      "defaultCount":1, "leader_for":["Intercessor Squad"]},
    {"name":"Chaplain with Jump Pack","points":75,"source":"Wahapedia 11ª (codex SM out. 2026)","verifiedAt":"2026-12-28","pointsSource":"MFM v1.7, consultado 2026-12-28","keywords":["INFANTRY","CHARACTER","CHAPLAIN","JUMP PACK","FLY","EXPLOSIVES","TACTICUS"],
      "abilities":["Core: Deep Strike, Leader",
        "Litany of Hate: os ataques melee da unidade têm [LANCE] (+1 ao ferir no turno em que fez charge)",
        "Exhortation of Rage: se a unidade está a metade da força ou menos, pode repetir os wound rolls dos ataques melee"],
      "weaponKeywordAura":{"keyword":"LANCE","meleeOnly":true},
      "rerollWoundsMeleeAtHalf":"Exhortation of Rage",
      "stats":{"M":"12\"","T":5,"SV":"3+","InvSV":"4+","W":4,"LD":"5+","OC":1},
      "ranged_weapons":[{"name":"Absolvor bolt pistol","keywords":["CLOSE-QUARTERS"],"range":"18\"","A":1,"BS":"3+","S":5,"AP":-2,"D":2}],
      "melee_weapons":[{"name":"Crozius arcanum","keywords":["CLEAVE 1"],"range":"Melee","A":5,"WS":"2+","S":6,"AP":-1,"D":2}],
      "defaultCount":1, "leader_for":["Vanguard Veteran Squad with Jump Packs"]},
    {"name":"Ancient","points":40,"source":"Wahapedia 11ª (codex SM out. 2026)","verifiedAt":"2026-12-28","pointsSource":"MFM v1.7, consultado 2026-12-28","keywords":["INFANTRY","CHARACTER","ANCIENT","EXPLOSIVES","TACTICUS"],
      "abilities":["Raise the Banner: no fim da tua Movement phase, se a unidade controla um objetivo, esse objetivo fica secured",
        "Honour of the Company: +1 Objective Control aos modelos da unidade"],
      "stats":{"M":"6\"","T":5,"SV":"3+","W":4,"LD":"6+","OC":2},
      "ranged_weapons":[
        {"name":"Bolt pistol","keywords":["CLOSE-QUARTERS"],"range":"12\"","A":1,"BS":"3+","S":5,"AP":-1,"D":1},
        {"name":"Bolt rifle - focused","profileOf":"Bolt rifle","keywords":["RAPID FIRE 1","HEAVY"],"range":"24\"","A":1,"BS":"3+","S":6,"AP":-1,"D":2},
        {"name":"Bolt rifle - saturation","profileOf":"Bolt rifle","keywords":["RAPID FIRE 1","ASSAULT"],"range":"24\"","A":2,"BS":"3+","S":5,"AP":-1,"D":1}
      ],
      "melee_weapons":[
        {"name":"Ceramite fists","profileOf":"Ancient melee","range":"Melee","A":4,"WS":"3+","S":5,"AP":0,"D":1},
        {"name":"Power weapon","profileOf":"Ancient melee","range":"Melee","A":5,"WS":"3+","S":5,"AP":-2,"D":1,"wargear_note":"só se a miniatura trocou o Bolt rifle pela Power weapon"}
      ],
      "defaultCount":1, "support_for":["Intercessor Squad"]},
    {"name":"Intercessor Squad","points":150,"source":"Wahapedia 11ª (codex SM out. 2026)","verifiedAt":"2026-12-28","pointsSource":"MFM v1.7, consultado 2026-12-28","pointsBySize":{"5":80,"10":150},"keywords":["INFANTRY","BATTLELINE","EXPLOSIVES","TACTICUS"],"stats":{"M":"6\"","T":5,"SV":"3+","W":2,"LD":"6+","OC":2},
      "abilities":["Bolter Discipline: ao disparar, +1 ao hit roll se a unidade ou o alvo estiver no alcance de um objetivo",
        "Tactical Mainstay: estar engaged ou battle-shocked não impede esta unidade de fazer uma ação, e a ação não a impede de disparar"],
      "askHitBonus":{"phase":"shooting","value":1,"name":"Bolter Discipline","question":"A tua unidade ou o alvo está no alcance de um objetivo?"},
      "ranged_weapons":[
        {"name":"Bolt pistol","keywords":["CLOSE-QUARTERS"],"range":"12\"","A":1,"BS":"3+","S":5,"AP":-1,"D":1},
        {"name":"Bolt rifle - focused","profileOf":"Bolt rifle","keywords":["RAPID FIRE 1","HEAVY"],"range":"24\"","A":1,"BS":"3+","S":6,"AP":-1,"D":2},
        {"name":"Bolt rifle - saturation","profileOf":"Bolt rifle","keywords":["RAPID FIRE 1","ASSAULT"],"range":"24\"","A":2,"BS":"3+","S":5,"AP":-1,"D":1},
        {"name":"Grenade launcher - frag","additional":true,"profileOf":"Grenade launcher","keywords":["BLAST 1"],"range":"24\"","A":4,"BS":"3+","S":4,"AP":-1,"D":1,"perModels":5},
        {"name":"Grenade launcher - krak","additional":true,"profileOf":"Grenade launcher","keywords":["RAPID FIRE 1"],"range":"24\"","A":1,"BS":"3+","S":10,"AP":-2,"D":3,"perModels":5}
      ],
      "melee_weapons":[
        {"name":"Knives and fists","range":"Melee","A":3,"WS":"3+","S":5,"AP":0,"D":1},
        {"name":"Chainsword","range":"Melee","A":5,"WS":"3+","S":5,"AP":-1,"D":1,"maxModels":1,"wargear_note":"só o sargento, se tiver a chainsword"},
        {"name":"Power fist","range":"Melee","A":3,"WS":"3+","S":8,"AP":-2,"D":2,"maxModels":1,"wargear_note":"só o sargento, se tiver o power fist"}
      ],
      "defaultCount":10},
    {"name":"Vanguard Veteran Squad with Jump Packs","points":100,"source":"Wahapedia 11ª (codex SM out. 2026)","verifiedAt":"2026-12-28","pointsSource":"MFM v1.7, consultado 2026-12-28","pointsTiers":[{"upTo":2,"bySize":{"5":100,"10":210}},{"from":3,"bySize":{"5":120,"10":230}}],"keywords":["INFANTRY","JUMP PACK","FLY","EXPLOSIVES","TACTICUS"],
      "abilities":["Core: Deep Strike",
        "Vanguard Assault: se a unidade fez charge neste turno, os ataques melee dela têm +1 Attack"],
      "meleeAttacksOnCharge":{"name":"Vanguard Assault","value":1},
      "stats":{"M":"12\"","T":5,"SV":"3+","W":2,"LD":"6+","OC":1},
      "ranged_weapons":[
        {"name":"Heavy bolt pistol","keywords":["CLOSE-QUARTERS"],"range":"18\"","A":1,"BS":"3+","S":5,"AP":-1,"D":1,"maxModels":4},
        {"name":"Plasma pistol - standard","profileOf":"Plasma pistol","keywords":["CLOSE-QUARTERS"],"range":"12\"","A":1,"BS":"3+","S":7,"AP":-2,"D":1,"maxModels":1},
        {"name":"Plasma pistol - supercharge","profileOf":"Plasma pistol","keywords":["CLOSE-QUARTERS","HAZARDOUS"],"range":"12\"","A":1,"BS":"3+","S":8,"AP":-3,"D":2,"maxModels":1}
      ],
      "melee_weapons":[
        {"name":"Master-crafted power weapon","range":"Melee","A":3,"WS":"3+","S":5,"AP":-2,"D":2},
        {"name":"Relic blade","keywords":["CLEAVE 1","LETHAL HITS"],"lethalHitsExceptTargets":["MONSTER","VEHICLE"],"range":"Melee","A":3,"WS":"3+","S":6,"AP":-2,"D":2,"maxModels":1,"wargear_note":"só o sargento, se tiver a relic blade"}
      ],
      "defaultCount":5},
    {"name":"Eradicator Squad with Heavy Bolters","points":100,"source":"Wahapedia 11ª (codex SM out. 2026)","verifiedAt":"2026-12-28","pointsSource":"MFM v1.7, consultado 2026-12-28","pointsTiers":[{"upTo":2,"bySize":{"3":100,"6":215}},{"from":3,"bySize":{"3":130,"6":245}}],"keywords":["INFANTRY","IMPERIUM","GRAVIS","EXPLOSIVES"],
      "abilities":["Overlapping Destruction: ao ser selecionada para disparar, escolhe 1 unidade inimiga; os Heavy bolters contra ela têm [BLAST 1]"],
      "conditionalBlast":{"weapon":"Heavy bolter","value":1},
      "stats":{"M":"5\"","T":6,"SV":"3+","W":3,"LD":"6+","OC":1},
      "ranged_weapons":[
        {"name":"Bolt pistol","keywords":["CLOSE-QUARTERS"],"range":"12\"","A":1,"BS":"3+","S":5,"AP":-1,"D":1},
        {"name":"Heavy bolter","keywords":["HEAVY","SUSTAINED HITS 1","RAPID FIRE 2"],"range":"36\"","A":3,"BS":"3+","S":6,"AP":-1,"D":2}
      ],
      "melee_weapons":[{"name":"Ceramite fists","range":"Melee","A":3,"WS":"3+","S":5,"AP":0,"D":1}],
      "defaultCount":3},
    {"name":"Land Speeder","points":115,"source":"Wahapedia 11ª (codex SM out. 2026)","verifiedAt":"2026-12-28","pointsSource":"MFM v1.7, consultado 2026-12-28","pointsTiers":[{"upTo":2,"bySize":{"1":115}},{"from":3,"bySize":{"1":125}}],"keywords":["VEHICLE","FLY","FRAME"],"stats":{"M":"14\"","T":8,"SV":"3+","W":9,"LD":"6+","OC":3},
      "ranged_weapons":[
        {"name":"Multi-melta","keywords":["MELTA 3"],"range":"18\"","A":2,"BS":"3+","S":10,"AP":-3,"D":"D3+2"},
        {"name":"Onslaught gatling cannon","profileOf":"Onslaught/Pyrecannon","keywords":["DEVASTATING WOUNDS"],"devastatingWoundsExceptTargets":["MONSTER","VEHICLE"],"range":"24\"","A":8,"BS":"3+","S":5,"AP":-1,"D":1},
        {"name":"Pyrecannon","profileOf":"Onslaught/Pyrecannon","keywords":["BLAST 2","TORRENT"],"range":"12\"","A":4,"BS":"N/A","S":6,"AP":-1,"D":1,"wargear_note":"em vez do Onslaught gatling cannon — usa a que a tua miniatura tem"},
        {"name":"Stormfury missile launcher","range":"48\"","A":1,"BS":"3+","S":10,"AP":-3,"D":"D3+3"}
      ],
      "melee_weapons":[{"name":"Armoured impact","range":"Melee","A":3,"WS":"4+","S":6,"AP":0,"D":1}],
      "abilities":["Core: Deep Strike",
        "Purgation Run: na tua Shooting phase, depois de disparar, pode mover até D6\"; se o fizer, não pode declarar charge neste turno"],
      "wingedSwarm":{"name":"Purgation Run","distance":"D6\""},
      "defaultCount":1},
    {"name":"Land Raider Redeemer","points":260,"source":"Wahapedia 11ª (codex SM out. 2026) + registo oficial v1.7","verifiedAt":"2026-12-30","pointsSource":"MFM v1.7, consultado 2026-12-30","pointsTiers":[{"upTo":1,"bySize":{"1":260}},{"from":2,"bySize":{"1":280}}],"keywords":["VEHICLE","EXPLOSIVES","FRAME","SMOKE","TRANSPORT"],"stats":{"M":"12\"","T":12,"SV":"2+","W":16,"LD":"6+","OC":5},
      "abilities":["Core: Damaged 6 (com 6 wounds ou menos, -1 a acertar), Deadly Demise D6",
        "Transporte: leva até 14 modelos de infantaria Space Marines. Os GRAVIS (Eradicators) e TERMINATOR contam por 2; não leva JUMP PACK",
        "Assault Ramp: na tua Movement phase, quando acaba um move normal, quem vai lá dentro pode sair logo (assault disembark)",
        "Wrath of the Machine Spirit: contra um alvo a 12\" ou menos, as armas de tiro têm [DEVASTATING WOUNDS], exceto contra MONSTER e VEHICLE"],
      "damaged":{"maxWounds":6,"hitPenalty":1},
      "deadlyDemise":"D6",
      "devWithin12":"Wrath of the Machine Spirit",
      "transport":{"capacity":14,"double":["GRAVIS","TERMINATOR"],"ramp":true},
      "ranged_weapons":[
        {"name":"Flamestorm cannon - esquerdo","keywords":["BLAST 2","TORRENT"],"range":"12\"","A":4,"BS":"N/A","S":6,"AP":-2,"D":2},
        {"name":"Flamestorm cannon - direito","keywords":["BLAST 2","TORRENT"],"range":"12\"","A":4,"BS":"N/A","S":6,"AP":-2,"D":2},
        {"name":"Twin assault cannon","keywords":["SUSTAINED HITS 1","TWIN-LINKED"],"range":"24\"","A":6,"BS":"3+","S":6,"AP":-2,"D":1},
        {"name":"Multi-melta","keywords":["MELTA 3"],"range":"18\"","A":2,"BS":"3+","S":10,"AP":-3,"D":"D3+2","wargear_note":"só se a miniatura a tiver"},
        {"name":"Storm bolter","keywords":["RAPID FIRE 2"],"range":"24\"","A":2,"BS":"3+","S":5,"AP":-1,"D":1,"wargear_note":"só se a miniatura o tiver"},
        {"name":"Hunter-killer missile","keywords":["ONE SHOT"],"range":"48\"","A":1,"BS":"2+","S":14,"AP":-3,"D":"D3+3","wargear_note":"só se a miniatura o tiver"}
      ],
      "melee_weapons":[{"name":"Armoured tracks","range":"Melee","A":6,"WS":"4+","S":8,"AP":0,"D":1}],
      "defaultCount":1},
    {"name":"Redemptor Dreadnought","points":180,"source":"Wahapedia 11ª (codex SM out. 2026) + registo oficial v1.7","verifiedAt":"2026-12-30","pointsSource":"MFM v1.7, consultado 2026-12-30","pointsTiers":[{"upTo":2,"bySize":{"1":180}},{"from":3,"bySize":{"1":200}}],"keywords":["VEHICLE","DREADNOUGHT","WALKER"],"stats":{"M":"8\"","T":10,"SV":"2+","W":12,"LD":"6+","OC":4},
      "abilities":["Core: Damaged 4 (com 4 wounds ou menos, -1 a acertar), Deadly Demise D3",
        "Duty Eternal: os ataques contra esta unidade com Strength maior que a Toughness dela têm -1 a ferir",
        "Macro plasma incinerator: esta arma custa mais 10 pontos"],
      "damaged":{"maxWounds":4,"hitPenalty":1},
      "deadlyDemise":"D3",
      "woundPenaltyIfStronger":"Duty Eternal",
      "ranged_weapons":[
        {"name":"Heavy onslaught gatling cannon","profileOf":"Arma principal do Redemptor","keywords":["DEVASTATING WOUNDS","SUSTAINED HITS 2"],"devastatingWoundsExceptTargets":["MONSTER","VEHICLE"],"sustainedHitsExceptTargets":["MONSTER","VEHICLE"],"range":"24\"","A":12,"BS":"3+","S":6,"AP":-1,"D":1,"wargear_note":"usa a arma principal que a miniatura tem"},
        {"name":"Macro plasma incinerator - standard","profileOf":"Arma principal do Redemptor","keywords":["BLAST 1"],"range":"36\"","A":"D3+3","BS":"3+","S":9,"AP":-3,"D":2,"wargear_note":"em vez do Heavy onslaught gatling cannon"},
        {"name":"Macro plasma incinerator - supercharge","profileOf":"Arma principal do Redemptor","keywords":["BLAST 1","HAZARDOUS"],"range":"36\"","A":"D3+3","BS":"3+","S":10,"AP":-4,"D":3,"wargear_note":"em vez do Heavy onslaught gatling cannon"},
        {"name":"Heavy flamer","profileOf":"Arma do punho do Redemptor","keywords":["BLAST 2","TORRENT"],"range":"12\"","A":3,"BS":"N/A","S":5,"AP":-1,"D":1,"wargear_note":"usa a que a miniatura tem"},
        {"name":"Onslaught gatling cannon","profileOf":"Arma do punho do Redemptor","keywords":["DEVASTATING WOUNDS"],"devastatingWoundsExceptTargets":["MONSTER","VEHICLE"],"range":"24\"","A":8,"BS":"3+","S":5,"AP":-1,"D":1,"wargear_note":"em vez do Heavy flamer"},
        {"name":"Fragstorm grenade launchers","profileOf":"Armas do corpo do Redemptor","keywords":["BLAST 2"],"range":"18\"","A":6,"BS":"3+","S":4,"AP":-1,"D":1,"wargear_note":"usa as que a miniatura tem"},
        {"name":"Storm bolters","profileOf":"Armas do corpo do Redemptor","keywords":["RAPID FIRE 4"],"range":"24\"","A":4,"BS":"3+","S":5,"AP":-1,"D":1,"wargear_note":"em vez dos Fragstorm grenade launchers"},
        {"name":"Icarus rocket pod","keywords":["ANTI-FLY 2+"],"range":"24\"","A":3,"BS":"3+","S":6,"AP":-1,"D":2,"wargear_note":"só se a miniatura o tiver"}
      ],
      "melee_weapons":[{"name":"Redemptor fist","range":"Melee","A":5,"WS":"3+","S":12,"AP":-3,"D":"D3+3"}],
      "defaultCount":1},
    {"name":"Eliminator Squad","points":85,"source":"Wahapedia 11ª (codex SM out. 2026) + registo oficial v1.7","verifiedAt":"2026-12-30","pointsSource":"MFM v1.7, consultado 2026-12-30","pointsTiers":[{"upTo":2,"bySize":{"3":85}},{"from":3,"bySize":{"3":95}}],"keywords":["INFANTRY","EXPLOSIVES","PHOBOS","SMOKE"],"stats":{"M":"8\"","T":4,"SV":"3+","W":2,"LD":"6+","OC":1},
      "abilities":["Core: Infiltrators, Stealth",
        "Chameleoline Cloaks: a distância a que esta unidade é vista quando está hidden é 3\" menor (12\" em vez de 15\")",
        "Special-issue Optics and Ammunition: na tua Shooting phase, ao ser escolhida para disparar, escolhe uma: as armas de tiro têm [IGNORES COVER]; ou uma unidade inimiga a 24\" passa a ver-se 6\" mais longe até esta acabar de disparar",
        "Las fusil: cada um custa mais 5 pontos"],
      "stealth":true,
      "optics":"Special-issue Optics",
      "ranged_weapons":[
        {"name":"Bolt sniper rifle","keywords":["HEAVY","PRECISION"],"range":"36\"","A":1,"BS":"3+","S":6,"AP":-2,"D":3},
        {"name":"Las fusil","keywords":["HEAVY"],"range":"36\"","A":1,"BS":"3+","S":10,"AP":-3,"D":"D3+3","wargear_note":"só as miniaturas que o têm"},
        {"name":"Instigator bolt carbine","keywords":["LETHAL HITS","PRECISION","RAPID FIRE 2"],"lethalHitsExceptTargets":["MONSTER","VEHICLE"],"range":"24\"","A":2,"BS":"2+","S":5,"AP":-2,"D":2,"maxModels":1,"wargear_note":"só o sargento, se a tiver"},
        {"name":"Bolt pistol","keywords":["CLOSE-QUARTERS"],"range":"12\"","A":1,"BS":"3+","S":5,"AP":-1,"D":1}
      ],
      "melee_weapons":[{"name":"Ceramite fists","range":"Melee","A":3,"WS":"3+","S":5,"AP":0,"D":1}],
      "defaultCount":3}
  ],
  orks: [
    {"name":"Warboss","points":100,"source":"Wahapedia 11ª (dez. 2026) + registo oficial v1.7","verifiedAt":"2026-12-28","pointsSource":"MFM v1.7, consultado 2026-12-28","warlordCp":"Da Boss","keywords":["INFANTRY","CHARACTER","EXPLOSIVES","WARBOSS"],"stats":{"M":"6\"","T":6,"SV":"4+","InvSV":"5+","W":6,"LD":"6+","OC":1},
      "abilities":[
        "Might Is Right: se a unidade fez charge move este turno, os ataques melee DESTE modelo têm +3 Attacks e +2 Strength",
        "Boss' Ammo Runt: 1x por batalha por unidade, ao ser selecionada para disparar, os ataques ranged deste modelo têm +1 ao hit roll",
        "Intimidating Motivation: 1x por ronda de batalha, na tua Movement phase, no início ou fim do move desta unidade, escolhe 1 unidade ORKS amiga a 6\": deixa de estar battle-shocked e fica riled up até ao início do teu próximo turno"
      ],
      "chargeBonus":{"attacks":3,"strength":2,"text":"Might Is Right: se a unidade fez charge move este turno, os ataques melee DESTE modelo têm +3 Attacks e +2 Strength."},
      "onceAbilities":[
        {"text":"Boss' Ammo Runt: ao ser selecionada para disparar, os ataques ranged deste modelo têm +1 ao hit roll.","scope":"battle","kind":"shooting","effect":"hitRollBonusRanged","value":1}
      ],
      "ranged_weapons":[
        {"name":"Kombi-rokkit - Busta Rokkit","range":"24\"","A":1,"BS":"5+","S":10,"AP":-2,"D":3},
        {"name":"Kombi-rokkit - Shoota","keywords":["LETHAL HITS","RAPID FIRE 1"],"lethalHitsExceptTargets":["MONSTER","VEHICLE"],"range":"18\"","A":2,"BS":"5+","S":4,"AP":0,"D":1},
        {"name":"Kombi-skorcha - Shoota","keywords":["LETHAL HITS","RAPID FIRE 1"],"lethalHitsExceptTargets":["MONSTER","VEHICLE"],"range":"18\"","A":2,"BS":"5+","S":4,"AP":0,"D":1},
        {"name":"Kombi-skorcha - Skorcha","keywords":["BLAST 1","TORRENT"],"range":"12\"","A":3,"BS":"N/A","S":5,"AP":0,"D":1},
        {"name":"Kustom shoota","keywords":["LETHAL HITS","RAPID FIRE 2"],"lethalHitsExceptTargets":["MONSTER","VEHICLE"],"range":"18\"","A":4,"BS":"5+","S":4,"AP":0,"D":1}
      ],
      "melee_weapons":[
        {"name":"Kustom choppa","keywords":["CLEAVE 2"],"range":"Melee","A":6,"WS":"2+","S":7,"AP":-2,"D":2},
        {"name":"Power klaw","range":"Melee","A":6,"WS":"2+","S":12,"AP":-2,"D":2}
      ],
      "defaultCount":1, "leader_for":["Boyz"]},
    {"name":"Bigboss","points":50,"source":"Wahapedia 11ª (dez. 2026) + registo oficial v1.7","verifiedAt":"2026-12-28","pointsSource":"MFM v1.7, consultado 2026-12-28","keywords":["INFANTRY","CHARACTER"],"stats":{"M":"6\"","T":5,"SV":"4+","W":5,"LD":"7+","OC":1},
      "abilities":["Sumfin' to Prove: os ataques melee da unidade têm +1 ao hit roll (permanente)"],
      "meleeHitBonus":1,
      "ranged_weapons":[{"name":"Slugga","keywords":["CLOSE-QUARTERS","LETHAL HITS"],"lethalHitsExceptTargets":["MONSTER","VEHICLE"],"range":"12\"","A":1,"BS":"5+","S":4,"AP":0,"D":1}],
      "melee_weapons":[{"name":"Big Choppa","keywords":["PRECISION"],"range":"Melee","A":5,"WS":"3+","S":7,"AP":-2,"D":2}],
      "defaultCount":1, "support_for":["Boyz"]},
    {"name":"Bannernob","points":25,"source":"Wahapedia 11ª (dez. 2026) + registo oficial v1.7","verifiedAt":"2026-12-28","pointsSource":"MFM v1.7, consultado 2026-12-28","keywords":["INFANTRY","CHARACTER"],
      "abilities":["Waaagh! Banner: +1 aos charge rolls da unidade"],
      "stats":{"M":"6\"","T":5,"SV":"4+","InvSV":"5+","W":4,"LD":"7+","OC":3},
      "ranged_weapons":[{"name":"Shoota","keywords":["LETHAL HITS","RAPID FIRE 1"],"lethalHitsExceptTargets":["MONSTER","VEHICLE"],"range":"18\"","A":2,"BS":"5+","S":4,"AP":0,"D":1}],
      "melee_weapons":[{"name":"Kustom Choppa","range":"Melee","A":4,"WS":"3+","S":5,"AP":-2,"D":2}],
      "defaultCount":1, "support_for":["Boyz"]},
    {"name":"Painboy","points":45,"source":"Wahapedia 11ª (dez. 2026) + registo oficial v1.7","verifiedAt":"2026-12-28","pointsSource":"MFM v1.7, consultado 2026-12-28","keywords":["INFANTRY","CHARACTER"],
      "abilities":["Crude Surgery: no Command phase, a unidade cura 3 wounds",
        "Catch Dat Red Bit: 1x por batalha por unidade, ao usar Crude Surgery soma D3 às wounds curadas"],
      "stats":{"M":"6\"","T":5,"SV":"5+","W":3,"LD":"7+","OC":1},
      "ranged_weapons":[],
      "melee_weapons":[
        {"name":"Dok's Toolz","range":"Melee","A":3,"WS":"3+","S":10,"AP":-2,"D":2},
        {"name":"'Urty syringe","keywords":["ANTI-INFANTRY 4+","DEVASTATING WOUNDS","EXTRA ATTACKS"],"devastatingWoundsOnlyTargets":["INFANTRY"],"range":"Melee","A":1,"WS":"3+","S":2,"AP":0,"D":"D6"}
      ],
      "defaultCount":1, "support_for":["Boyz"]},
    {"name":"Weirdboy","points":60,"source":"Wahapedia 11ª (dez. 2026) + registo oficial v1.7","verifiedAt":"2026-12-28","pointsSource":"MFM v1.7, consultado 2026-12-28","keywords":["INFANTRY","CHARACTER","PSYKER"],"stats":{"M":"6\"","T":5,"SV":"5+","W":4,"LD":"7+","OC":1},
      "abilities":["Core: Deadly Demise D3, Support",
        "Da Jump (psíquica, 1 por ronda de batalha, 1x por exército): na tua Movement phase rola 1D6 — com 1 a unidade fica battle-shocked; a unidade vai para strategic reserves e ganha Deep Strike",
        "Warpath (psíquica, 1 por ronda de batalha): ao ser selecionada para lutar rola 1D6 — com 1 a unidade fica battle-shocked; os ataques melee da unidade repetem wound rolls de 1 e têm [PSYCHIC]"],
      "deadlyDemise":"D3",
      "ranged_weapons":[{"name":"Power Vomit","keywords":["BLAST 1","HAZARDOUS","PSYCHIC","TORRENT"],"range":"12\"","A":3,"BS":"N/A","S":5,"AP":-3,"D":2}],
      "melee_weapons":[{"name":"Copper Staff","keywords":["PSYCHIC"],"range":"Melee","A":3,"WS":"3+","S":8,"AP":-1,"D":2}],
      "defaultCount":1, "support_for":["Boyz"]},
    {"name":"Boyz","points":85,"source":"Wahapedia 11ª (dez. 2026) + registo oficial v1.7","verifiedAt":"2026-12-28","pointsSource":"MFM v1.7, consultado 2026-12-28","pointsTiers":[{"upTo":3,"bySize":{"10":85,"20":170}},{"from":4,"bySize":{"10":95,"20":180}}],"keywords":["INFANTRY","BATTLELINE","EXPLOSIVES","MOB"],
      "abilities":["Ammo Runts: 1x por batalha, ao ser selecionada para disparar, os ataques ranged da unidade têm +1 ao hit roll",
        "Tide of Muscle: se a unidade fez charge move este turno, as armas melee da unidade têm LETHAL HITS",
        "Never Too Busy to Fight: estar engaged não impede esta unidade de começar uma ação"],
      "lethalHitsOnCharge":"Tide of Muscle: melee weapons gain LETHAL HITS in turn this unit made a charge move",
      "onceAbilities":[
        {"text":"Ammo Runts: ao ser selecionada para disparar, os ataques ranged da unidade têm +1 ao hit roll.","scope":"battle","kind":"shooting","effect":"hitRollBonusRanged","value":1,"applies":"unit"}
      ],
      "multiProfile":[
        {"key":"boss_nob","label":"Boss Nob","stats":{"M":"6\"","T":5,"SV":"5+","W":3,"LD":"7+","OC":2},"count":1},
        {"key":"boyz","label":"Boyz","stats":{"M":"6\"","T":5,"SV":"5+","W":1,"LD":"7+","OC":2},"count":9}
      ],
      "ranged_weapons":[
        {"name":"Slugga","exceptPer":10,"keywords":["CLOSE-QUARTERS","LETHAL HITS"],"lethalHitsExceptTargets":["MONSTER","VEHICLE"],"range":"12\"","A":1,"BS":"5+","S":4,"AP":0,"D":1},
        {"name":"Shoota","exceptPer":10,"keywords":["LETHAL HITS","RAPID FIRE 1"],"lethalHitsExceptTargets":["MONSTER","VEHICLE"],"range":"18\"","A":2,"BS":"5+","S":4,"AP":0,"D":1},
        {"name":"Kombi-skorcha - Shoota","keywords":["LETHAL HITS","RAPID FIRE 1"],"lethalHitsExceptTargets":["MONSTER","VEHICLE"],"range":"18\"","A":2,"BS":"5+","S":4,"AP":0,"D":1,"perModels":10,"nob":true,"wargear_note":"só o Nob"},
        {"name":"Kombi-skorcha - Skorcha","keywords":["BLAST 1","TORRENT"],"range":"12\"","A":3,"BS":"N/A","S":5,"AP":0,"D":1,"perModels":10,"nob":true,"wargear_note":"só o Nob"},
        {"name":"Big Shoota","perModels":10,"keywords":["LETHAL HITS","RAPID FIRE 2"],"lethalHitsExceptTargets":["MONSTER","VEHICLE"],"range":"36\"","A":3,"BS":"5+","S":4,"AP":0,"D":1},
        {"name":"Rokkit Launcha - Busta","profileOf":"Rokkit Launcha","perModels":10,"range":"24\"","A":2,"BS":"5+","S":10,"AP":-2,"D":3},
        {"name":"Rokkit Launcha - Blasta","profileOf":"Rokkit Launcha","perModels":10,"keywords":["BLAST 2"],"range":"24\"","A":2,"BS":"5+","S":4,"AP":0,"D":1},
        {"name":"Burna","perModels":10,"keywords":["BLAST 1","TORRENT"],"range":"12\"","A":3,"BS":"N/A","S":4,"AP":0,"D":1}
      ],
      "melee_weapons":[
        {"name":"Choppa","range":"Melee","A":3,"WS":"3+","S":5,"AP":-1,"D":1},
        {"name":"Big choppa","profileOf":"Nob melee","perModels":10,"keywords":["CLEAVE 2"],"range":"Melee","A":4,"WS":"3+","S":7,"AP":-1,"D":2,"wargear_note":"só o Nob, se tiver esta arma"},
        {"name":"Kustom choppa","profileOf":"Nob melee","perModels":10,"range":"Melee","A":4,"WS":"3+","S":5,"AP":-2,"D":2,"wargear_note":"só o Nob, se tiver esta arma"},
        {"name":"Power klaw","profileOf":"Nob melee","perModels":10,"range":"Melee","A":3,"WS":"3+","S":10,"AP":-2,"D":2,"wargear_note":"só o Nob, se tiver esta arma"}
      ]},
    {"name":"Gretchin","points":45,"source":"Wahapedia 11ª (dez. 2026) + registo oficial v1.7","verifiedAt":"2026-12-28","pointsSource":"MFM v1.7, consultado 2026-12-28","pointsBySize":{"10":45,"20":90},"keywords":["INFANTRY","GROTS"],"stats":{"M":"6\"","T":2,"SV":"6+","W":1,"LD":"8+","OC":1},
      "abilities":["Thievin' Scavengers: no fim da tua Movement phase, se a unidade controla um objetivo, esse objetivo fica secured"],
      "halfSeat":true,
      "ranged_weapons":[{"name":"Grot Blasta","keywords":["CLOSE-QUARTERS"],"range":"12\"","A":1,"BS":"4+","S":3,"AP":0,"D":1}],
      "melee_weapons":[{"name":"Scavenged Shivs","range":"Melee","A":1,"WS":"5+","S":2,"AP":0,"D":1}],
      "defaultCount":10},
    {"name":"Wartrakks","points":70,"source":"Wahapedia 11ª (dez. 2026) + registo oficial v1.7","verifiedAt":"2026-12-28","pointsSource":"MFM v1.7, consultado 2026-12-28","pointsBySize":{"1":70,"2":130},"bustEm":true,"abilities":["Speednob Support: Lone Operative enquanto todos os modelos estiverem a 3\" de outra unidade SPEED FREEKS amiga","Bust 'Em: depois de disparar, escolhe 1 unidade inimiga atingida; até ao fim do turno, os ataques SPEED FREEKS contra ela têm [LETHAL HITS]"],"keywords":["MOUNTED","SPEED FREEKS"],"stats":{"M":"12\"","T":6,"SV":"4+","InvSV":"6+","W":7,"LD":"7+","OC":3},
      "ranged_weapons":[
        {"name":"Kustom Shoota","keywords":["LETHAL HITS","RAPID FIRE 2"],"lethalHitsExceptTargets":["MONSTER","VEHICLE"],"range":"18\"","A":4,"BS":"5+","S":4,"AP":0,"D":1},
        {"name":"Multi-busta Launcha","additional":true,"range":"24\"","A":"D3+3","BS":"5+","S":10,"AP":-2,"D":3}
      ],
      "melee_weapons":[{"name":"Kustom Choppa","range":"Melee","A":4,"WS":"3+","S":5,"AP":-2,"D":2}],
      "defaultCount":1},
    {"name":"Big Mek Dakkarig","points":165,"source":"Wahapedia 11ª (dez. 2026) + registo oficial v1.7","verifiedAt":"2026-12-28","pointsSource":"MFM v1.7, consultado 2026-12-28","pointsTiers":[{"upTo":2,"bySize":{"1":165}},{"from":3,"bySize":{"1":190}}],"keywords":["VEHICLE","CHARACTER","WALKER","BIG MEK"],"stats":{"M":"8\"","T":8,"SV":"3+","InvSV":"5+","W":11,"LD":"7+","OC":3},
      "abilities":["Blitz Dem Gitz!: o Blitzkannon tem +6 Attacks contra alvos que NÃO sejam MONSTER/VEHICLE",
        "Even More Dakka: se a unidade está riled up, os ataques ranged dela têm [SUSTAINED HITS 1]",
        "Core: Deadly Demise 1"],
      "sustainedWhenRiled":1,
      "deadlyDemise":1,
      "attacksBonusVsNonMV":{"weapon":"Blitzkannon","attacks":6},
      "ranged_weapons":[
        {"name":"Blitzkannon","keywords":["IGNORES COVER","LETHAL HITS"],"lethalHitsExceptTargets":["MONSTER","VEHICLE"],"range":"24\"","A":8,"BS":"4+","S":7,"AP":-2,"D":2},
        {"name":"Multi-busta Launcha","keywords":["IGNORES COVER","LETHAL HITS"],"range":"24\"","A":6,"BS":"5+","S":10,"AP":-2,"D":3}
      ],
      "melee_weapons":[{"name":"Stompy Feet","range":"Melee","A":4,"WS":"3+","S":6,"AP":-1,"D":1}],
      "defaultCount":1},
    {"name":"Nazdreg","points":175,"source":"Wahapedia 11ª (dez. 2026) + registo oficial v1.7","verifiedAt":"2026-12-28","pointsSource":"MFM v1.7, consultado 2026-12-28","warlordCp":"Da Boss","keywords":["INFANTRY","CHARACTER","EPIC HERO","MEGA ARMOUR","WARBOSS"],"stats":{"M":"5\"","T":7,"SV":"2+","InvSV":"5+","W":8,"LD":"6+","OC":1},
      "abilities":["Core: Deep Strike, Leader (só de Meganobz)",
        "Intimidating Motivation: 1x por ronda de batalha por exército, na tua Movement phase, no início ou fim do move desta unidade, escolhe 1 unidade ORKS amiga a 6\": deixa de estar battle-shocked e fica riled up até ao início do teu próximo turno",
        "Nazdreg's Know-wotz: a unidade tem Deep Strike e os ataques ranged dela têm [IGNORES COVER]",
        "Supreme Kunnin': 1x por fase por exército, na Movement phase do adversário, quando uma unidade inimiga acaba um move a 8\" desta, se não estiver engaged pode fazer um normal move até D6\" (até 5\" se estiver riled up)"],
      "ranged_weapons":[
        {"name":"Kustom Blasta X - Gatler","profileOf":"Kustom Blasta X","keywords":["HAZARDOUS","IGNORES COVER"],"range":"24\"","A":6,"BS":"4+","S":9,"AP":-2,"D":3},
        {"name":"Kustom Blasta X - Shoota","profileOf":"Kustom Blasta X","keywords":["IGNORES COVER","LETHAL HITS","RAPID FIRE 2"],"lethalHitsExceptTargets":["MONSTER","VEHICLE"],"range":"18\"","A":4,"BS":"4+","S":5,"AP":-1,"D":1},
        {"name":"Kustom Blasta X - Skorcha","profileOf":"Kustom Blasta X","keywords":["BLAST 1","IGNORES COVER","TORRENT"],"range":"12\"","A":3,"BS":"N/A","S":5,"AP":-1,"D":1}
      ],
      "melee_weapons":[
        {"name":"Moonchewa","keywords":["CLEAVE 1","TWIN-LINKED"],"range":"Melee","A":5,"WS":"2+","S":12,"AP":-2,"D":3},
        {"name":"Kustom Blasta X (combate)","keywords":["CLEAVE 1","EXTRA ATTACKS"],"range":"Melee","A":6,"WS":"2+","S":5,"AP":-1,"D":1}
      ],
      "defaultCount":1, "leader_for":["Meganobz"]},
    {"name":"Mek Gunz","points":55,"source":"Wahapedia 11ª (dez. 2026) + registo oficial v1.7","verifiedAt":"2026-12-28","pointsSource":"MFM v1.7, consultado 2026-12-28","pointsTiers":[{"upTo":2,"bySize":{"1":55,"2":110,"3":165}},{"from":3,"bySize":{"1":65,"2":120,"3":175}}],"keywords":["VEHICLE","FRAME","GROTS"],"stats":{"M":"5\"","T":6,"SV":"4+","InvSV":"6+","W":6,"LD":"8+","OC":2},
      "abilities":["Madcap Artillery: na tua Shooting phase, depois de disparar, escolhe 1 unidade inimiga atingida. Até ao início do teu próximo turno: Smasha Gun, -2\" de Move; Bubblechukka, os alvos dela têm cobertura; Kustom Mega-kannon, -1 Ld; Traktor Kannon, não pode voar",
        "Grot Crew: os 5 Grots são marcadores de wounds. Tira um por cada wound perdida; o canhão é a última"],
      "ranged_weapons":[
        {"name":"Smasha Gun","profileOf":"Canhão","keywords":["BLAST 1"],"range":"48\"","A":4,"BS":"4+","S":7,"AP":-3,"D":3,"wargear_note":"só o canhão que a miniatura tem"},
        {"name":"Bubblechukka","profileOf":"Canhão","keywords":["BLAST 3","LETHAL HITS"],"range":"48\"","A":8,"BS":"4+","S":3,"AP":-3,"D":1,"wargear_note":"só o canhão que a miniatura tem"},
        {"name":"Kustom Mega-kannon","profileOf":"Canhão","keywords":["BLAST 1","HAZARDOUS"],"range":"36\"","A":"D3+1","BS":"4+","S":12,"AP":-2,"D":4,"wargear_note":"só o canhão que a miniatura tem"},
        {"name":"Traktor Kannon","profileOf":"Canhão","keywords":["ANTI-FLY 2+"],"range":"48\"","A":2,"BS":"4+","S":6,"AP":-2,"D":"D3+3","wargear_note":"só o canhão que a miniatura tem"}
      ],
      "melee_weapons":[{"name":"Scavenged Shivs","range":"Melee","A":5,"WS":"5+","S":2,"AP":0,"D":1}],
      "defaultCount":1},
    {"name":"Trukk","points":70,"source":"Wahapedia 11ª (dez. 2026) + registo oficial v1.7","verifiedAt":"2026-12-28","pointsSource":"MFM v1.7, consultado 2026-12-28","pointsTiers":[{"upTo":3,"bySize":{"1":70}},{"from":4,"bySize":{"1":80}}],"keywords":["VEHICLE","DEDICATED TRANSPORT","FRAME","SPEED FREEKS","TRANSPORT"],"stats":{"M":"12\"","T":8,"SV":"4+","InvSV":"6+","W":10,"LD":"7+","OC":2},
      "abilities":["Core: Deadly Demise D3, Firing Deck 12",
        "Transporte: leva até 12 modelos ORKS INFANTRY. Os de MEGA ARMOUR contam por 2; não leva JUMP PACK nem o Ghazghkull",
        "Pilin' Out: na Movement phase do adversário, quando uma unidade inimiga acaba um move a 8\" deste modelo, quem vai lá dentro pode sair (rapid disembark, até 3\")"],
      "transport":{"capacity":12,"double":["MEGA ARMOUR"],"deck":true,"pilin":true},
      "deadlyDemise":"D3",
      "ranged_weapons":[
        {"name":"Dual Big Shoota","profileOf":"Arma do Trukk","keywords":["LETHAL HITS","RAPID FIRE 4"],"lethalHitsExceptTargets":["MONSTER","VEHICLE"],"range":"36\"","A":6,"BS":"5+","S":5,"AP":0,"D":1},
        {"name":"Rokkit Launcha - Blasta","profileOf":"Arma do Trukk","keywords":["BLAST 2"],"range":"24\"","A":2,"BS":"5+","S":4,"AP":0,"D":1,"wargear_note":"em vez da Dual Big Shoota"},
        {"name":"Rokkit Launcha - Busta","profileOf":"Arma do Trukk","range":"24\"","A":2,"BS":"5+","S":10,"AP":-2,"D":3,"wargear_note":"em vez da Dual Big Shoota"}
      ],
      "melee_weapons":[
        {"name":"Spiked Ram","keywords":["CLEAVE 1"],"range":"Melee","A":3,"WS":"3+","S":6,"AP":0,"D":1},
        {"name":"Grabbin' Klaw","profileOf":"Extra do Trukk","keywords":["EXTRA ATTACKS"],"range":"Melee","A":2,"WS":"3+","S":10,"AP":-2,"D":2,"wargear_note":"só se a miniatura tiver a garra"},
        {"name":"Buzzsaw","profileOf":"Extra do Trukk","keywords":["CLEAVE 1","EXTRA ATTACKS"],"range":"Melee","A":2,"WS":"3+","S":6,"AP":-1,"D":2,"wargear_note":"só se a miniatura tiver a serra"}
      ],
      "defaultCount":1}
  ],
  // Tyranids — adicionados via pedido do utilizador (fonte: wahapedia.ru,
  // cruzado com o Faction Pack oficial v1.2 em Psychophage/Termagants).
  // "keywords" (tipo de unidade: INFANTRY/MONSTER/CHARACTER) não vinha no
  // texto colado pelo utilizador — preenchido aqui a partir de conhecimento
  // geral das datasheets (classificação factual, não uma regra/ability),
  // só para o ANTI-X continuar a funcionar; convém confirmar/corrigir.
  tyranids: [
    {"name":"Winged Tyranid Prime","points":65,"source":"Wahapedia 11ª (dez. 2026) + registo oficial v1.7","verifiedAt":"2026-12-28","pointsSource":"MFM v1.7, consultado 2026-12-28","keywords":["INFANTRY","CHARACTER","FLY","GREAT DEVOURER","SYNAPSE","VANGUARD INVADER"],
      "stats":{"M":"12\"","T":5,"SV":"4+","W":6,"LD":"7+","OC":1},
      "ranged_weapons":[],
      "melee_weapons":[{"name":"Prime talons","range":"Melee","A":6,"WS":"2+","S":6,"AP":-1,"D":2}],
      "abilities":[
        "Core: Deep Strike, Leader",
        "Faction: Shadow in the Warp, Synapse",
        "Alpha Warrior: enquanto lidera uma unidade, as armas dessa unidade têm [SUSTAINED HITS 1]",
        "Death Blow: se for destruído em combate antes de ter lutado nesta fase, rola 1D6 — num 4+, não é removido, luta depois do atacante terminar os ataques, e só depois é removido"
      ],
      "weaponKeywordAura": {"keyword": "SUSTAINED HITS", "value": 1},
      "leadingOnly": ["weaponKeywordAura"],
      // Pode liderar os Gargoyles (confirmado pelo utilizador). Os Neurogaunts
      // continuam a ser liderados só pelo Neurotyrant.
      "leader_for":["Gargoyles"],
      "defaultCount":1},
    {"name":"Neurotyrant","points":120,"source":"Wahapedia 11ª (dez. 2026) + registo oficial v1.7","verifiedAt":"2026-12-28","pointsSource":"MFM v1.7, consultado 2026-12-28","warlordCp":"Strategic Commander","keywords":["MONSTER","CHARACTER","PSYKER","FLY","GREAT DEVOURER","SYNAPSE"],
      "stats":{"M":"6\"","T":8,"SV":"4+","InvSV":"4+","W":9,"LD":"7+","OC":3},
      "ranged_weapons":[{"name":"Psychic scream","keywords":["IGNORES COVER","PSYCHIC","TORRENT"],"range":"18\"","A":"2D6","BS":"N/A","S":5,"AP":-1,"D":2}],
      "melee_weapons":[{"name":"Neurotyrant claws and lashes","range":"Melee","A":6,"WS":"3+","S":5,"AP":0,"D":1}],
      "abilities":[
        "Core: Leader",
        "Faction: Synapse, Shadow in the Warp, Strategic Commander",
        "Node Lash: enquanto lidera uma unidade, +1 ao hit roll dessa unidade; se o alvo estiver Battle-shocked, +1 ao wound roll também",
        "Psychic Terror: reduz em 1 o teste de Battleshock que os inimigos fazem quando se ativa Shadow in the Warp",
        "Neuroloids: na Command Phase, até 2 unidades amigas a 18\" ficam sempre dentro do alcance de Synapse até à próxima Command Phase"
      ],
      "nodeLash": {"hit": 1, "woundVsBattleshocked": 1},
      "leadingOnly": ["nodeLash"],
      "leader_for":["Neurogaunts"],
      "defaultCount":1},
    {"name":"Screamer-Killer","points":125,"source":"Wahapedia 11ª (dez. 2026) + registo oficial v1.7","verifiedAt":"2026-12-28","pointsSource":"MFM v1.7, consultado 2026-12-28","pointsTiers":[{"upTo":2,"bySize":{"1":125}},{"from":3,"bySize":{"1":135}}],"keywords":["MONSTER"],
      "stats":{"M":"8\"","T":9,"SV":"2+","W":10,"LD":"8+","OC":3},
      "ranged_weapons":[{"name":"Bio-plasmic scream","keywords":["ASSAULT","BLAST"],"range":"18\"","A":"D6+3","BS":"4+","S":8,"AP":-2,"D":1}],
      "melee_weapons":[{"name":"Screamer-killer talons","range":"Melee","A":10,"WS":"3+","S":10,"AP":-2,"D":3}],
      "abilities":[
        "Core: Deadly Demise 1",
        "Faction: Synapse",
        "Death Scream: depois de disparar, uma unidade atingida tem de testar Battleshock com -1"
      ],
      "deathScreamOnHit": "Death Scream: depois de disparar, uma unidade atingida tem de testar Battleshock com -1",
      "deadlyDemise": 1,
      "defaultCount":1},
    {"name":"Psychophage","points":110,"source":"Wahapedia 11ª (dez. 2026) + registo oficial v1.7","verifiedAt":"2026-12-28","pointsSource":"MFM v1.7, consultado 2026-12-28","keywords":["MONSTER","SMOKE","HARVESTER","GREAT DEVOURER"],
      "stats":{"M":"12\"","T":9,"SV":"3+","W":10,"LD":"8+","OC":3},
      "ranged_weapons":[{"name":"Psychoclastic torrent","keywords":["IGNORES COVER","TORRENT"],"range":"12\"","A":"D6","BS":"N/A","S":6,"AP":-1,"D":1}],
      "melee_weapons":[{"name":"Talons and betentacled maw","keywords":["ANTI-PSYKER 4+","DEVASTATING WOUNDS"],"range":"Melee","A":6,"WS":"3+","S":6,"AP":-2,"D":2}],
      "abilities":[
        "Core: Deadly Demise 1, Feel No Pain 5+",
        "Faction: Synapse",
        "Bio-stimulus: depois de disparar, uma unidade inimiga atingida sofre +1 AP em ataques corpo-a-corpo Tyranid contra ela até ao fim do turno (só uma vez por turno)",
        "Feeding Frenzy: +1 ao hit roll corpo-a-corpo contra alvos Below Starting Strength, +1 ao wound roll também se Below Half-strength"
      ],
      "deadlyDemise": 1,
      "defaultCount":1},
    {"name":"Haruspex","points":125,"source":"Wahapedia 11ª (dez. 2026) + registo oficial v1.7","verifiedAt":"2026-12-28","pointsSource":"MFM v1.7, consultado 2026-12-28","pointsTiers":[{"upTo":2,"bySize":{"1":125}},{"from":3,"bySize":{"1":135}}],"keywords":["MONSTER","HARVESTER"],
      "stats":{"M":"8\"","T":11,"SV":"3+","W":14,"LD":"8+","OC":4},
      "ranged_weapons":[{"name":"Grasping tongue","keywords":["PRECISION"],"range":"12\"","A":1,"BS":"3+","S":6,"AP":-2,"D":"D6+1"}],
      "melee_weapons":[
        {"name":"Ravenous maw","range":"Melee","A":14,"WS":"3+","S":7,"AP":-1,"D":2},
        {"name":"Shovelling claws","keywords":["EXTRA ATTACKS"],"range":"Melee","A":4,"WS":"3+","S":14,"AP":-2,"D":"D6+1"}
      ],
      "abilities":[
        "Core: Deadly Demise D3",
        "Faction: Synapse",
        "Grisly Spectacle: cada vez que este modelo é selecionado para lutar, depois de resolver os ataques, se uma ou mais unidades inimigas foram destruídas por esses ataques, cada unidade inimiga a 6\" deste modelo tem de fazer um teste de Battle-shock",
        "Damaged (1-5 wounds remaining): subtrai 1 ao hit roll"
      ],
      "deadlyDemise":"D3",
      "grislySpectacle":true,
      "damaged":{"maxWounds":5,"hitPenalty":1},
      "defaultCount":1},
    {"name":"Exocrine","points":145,"source":"Wahapedia 11ª (dez. 2026) + registo oficial v1.7","verifiedAt":"2026-12-28","pointsSource":"MFM v1.7, consultado 2026-12-28","pointsTiers":[{"upTo":2,"bySize":{"1":145}},{"from":3,"bySize":{"1":155}}],"keywords":["MONSTER"],
      "stats":{"M":"8\"","T":10,"SV":"3+","W":14,"LD":"8+","OC":4},
      "ranged_weapons":[{"name":"Bio-plasmic cannon","keywords":["BLAST","HEAVY"],"range":"36\"","A":"D6+3","BS":"3+","S":10,"AP":-3,"D":3}],
      "melee_weapons":[{"name":"Powerful limbs","range":"Melee","A":3,"WS":"3+","S":7,"AP":0,"D":2}],
      "abilities":[
        "Core: Deadly Demise D3",
        "Faction: Synapse",
        "Symbiotic Targeting: no Shooting phase, depois deste modelo disparar, escolhe uma unidade inimiga atingida por um ou mais desses ataques. Até ao fim da fase, sempre que um modelo Tyranids amigo fizer um ataque contra essa unidade, pode repetir um hit roll de 1",
        "Damaged (1-5 wounds remaining): subtrai 1 ao hit roll"
      ],
      "deadlyDemise":"D3",
      "symbioticTargeting":true,
      "damaged":{"maxWounds":5,"hitPenalty":1},
      "defaultCount":1},
    {"name":"Neurolictor","points":80,"source":"Wahapedia 11ª (dez. 2026) + registo oficial v1.7","verifiedAt":"2026-12-28","pointsSource":"MFM v1.7, consultado 2026-12-28","pointsTiers":[{"upTo":2,"bySize":{"1":80}},{"from":3,"bySize":{"1":90}}],"keywords":["INFANTRY","VANGUARD INVADER","SYNAPSE"],
      "stats":{"M":"8\"","T":5,"SV":"4+","InvSV":"4+","W":7,"LD":"7+","OC":1},
      "ranged_weapons":[],
      "melee_weapons":[{"name":"Piercing claws and talons","keywords":["PRECISION"],"range":"Melee","A":6,"WS":"2+","S":6,"AP":-2,"D":1}],
      "abilities":[
        "Core: Infiltrators, Lone Operative, Stealth",
        "Faction: Shadow in the Warp, Synapse",
        "Feeder Tendrils: cada vez que este modelo destrói um modelo inimigo CHARACTER, ganhas 1CP",
        "Neural Disruption: no teu Command phase, escolhe uma unidade inimiga a 12\" deste modelo — essa unidade tem de fazer um teste de Battle-shock",
        "Psychological Saboteur (Aura): enquanto uma unidade inimiga estiver a 12\" deste modelo, se essa unidade estiver Battle-shocked: os ataques dela têm -1 ao Hit roll; os ataques de modelos Tyranids amigos contra ela têm +1 ao Wound roll"
      ],
      "feederTendrils":true,"neuralDisruption":true,"psychologicalSaboteur":true,"stealth":true,
      "defaultCount":1},
    {"name":"Gargoyles","points":75,"source":"Wahapedia 11ª (dez. 2026) + registo oficial v1.7","verifiedAt":"2026-12-28","pointsSource":"MFM v1.7, consultado 2026-12-28","keywords":["INFANTRY","BATTLELINE","FLY","ENDLESS MULTITUDE","VANGUARD INVADER"],
      "stats":{"M":"12\"","T":3,"SV":"6+","W":1,"LD":"8+","OC":2},
      "ranged_weapons":[{"name":"Fleshborer","keywords":["ASSAULT"],"range":"18\"","A":1,"BS":"4+","S":5,"AP":0,"D":1}],
      "melee_weapons":[{"name":"Blinding venom","range":"Melee","A":1,"WS":"4+","S":3,"AP":0,"D":1}],
      "abilities":[
        "Core: Deep Strike",
        "Faction: Synapse",
        "Winged Swarm: no teu Shooting phase, depois desta unidade disparar, se não estiver dentro de Engagement Range de nenhuma unidade inimiga, pode fazer um Normal move de até 6\". Se o fizer, até ao fim do turno esta unidade não é elegível para declarar charge"
      ],
      "wingedSwarm":true,
      "pointsBySize":{"10":75,"20":150},
      "defaultCount":10},
    {"name":"Von Ryan's Leapers","points":55,"source":"Wahapedia 11ª (dez. 2026) + registo oficial v1.7","verifiedAt":"2026-12-28","pointsSource":"MFM v1.7, consultado 2026-12-28","pointsBySize":{"3":55,"6":105},"keywords":["INFANTRY"],
      "stats":{"M":"10\"","T":5,"SV":"4+","InvSV":"6+","W":3,"LD":"8+","OC":1},
      "ranged_weapons":[],
      "melee_weapons":[{"name":"Leaper's talons","range":"Melee","A":6,"WS":"3+","S":5,"AP":-1,"D":1}],
      "abilities":[
        "Core: Fights First, Infiltrators, Stealth",
        "Faction: Synapse",
        "Pouncing Leap: Heroic Intervention nesta unidade custa -1CP e não conta para o limite de uma vez por fase",
        "Stealth: tem sempre benefício de cobertura contra tiro (-1 ao BS de quem dispara), mesmo contra [IGNORES COVER]"
      ],
      "stealth":true,
      "fightsFirst":true,
      "defaultCount":3},
    {"name":"Termagants","points":110,"source":"Wahapedia 11ª (dez. 2026) + registo oficial v1.7","verifiedAt":"2026-12-28","pointsSource":"MFM v1.7, consultado 2026-12-28","pointsBySize":{"10":55,"20":110},"keywords":["INFANTRY","BATTLELINE","ENDLESS MULTITUDE"],
      "stats":{"M":"6\"","T":3,"SV":"5+","W":1,"LD":"8+","OC":2},
      "ranged_weapons":[
        {"name":"Fleshborer","keywords":["ASSAULT"],"range":"18\"","A":1,"BS":"4+","S":5,"AP":0,"D":1},
        {"name":"Termagant devourer","range":"18\"","A":2,"BS":"4+","S":4,"AP":0,"D":1,"wargear_note":"substitui o fleshborer de qualquer modelo"},
        {"name":"Termagant spinefists","keywords":["ASSAULT","PISTOL","TWIN-LINKED"],"range":"12\"","A":2,"BS":"4+","S":3,"AP":0,"D":1,"wargear_note":"substitui o fleshborer de qualquer modelo"},
        {"name":"Shardlauncher","keywords":["BLAST","HEAVY"],"range":"18\"","A":"D3","BS":"4+","S":5,"AP":0,"D":1,"wargear_note":"1 por cada 10 modelos"},
        {"name":"Spike rifle","keywords":["HEAVY"],"range":"24\"","A":1,"BS":"4+","S":4,"AP":-1,"D":1,"wargear_note":"1 por cada 10 modelos"},
        {"name":"Strangleweb","keywords":["ASSAULT","DEVASTATING WOUNDS","TORRENT"],"range":"18\"","A":"D6","BS":"N/A","S":2,"AP":0,"D":1,"wargear_note":"1 por cada 10 modelos"}
      ],
      "melee_weapons":[{"name":"Chitinous claws and teeth","range":"Melee","A":1,"WS":"4+","S":3,"AP":0,"D":1}],
      "abilities":[
        "Faction: Synapse",
        "Skulking Horrors: se um inimigo terminar um movimento a 8\" desta unidade (e ela não estiver em combate), pode fazer um movimento normal de até D6\""
      ],
      "defaultCount":20},
    {"name":"Ripper Swarms","points":40,"source":"Wahapedia 11ª (dez. 2026) + registo oficial v1.7","verifiedAt":"2026-12-28","pointsSource":"MFM v1.7, consultado 2026-12-28","pointsBySize":{"1":30,"2":40,"3":50},"keywords":["SWARM"],
      "stats":{"M":"6\"","T":2,"SV":"6+","W":4,"LD":"8+","OC":0},
      "ranged_weapons":[{"name":"Spinemaws","keywords":["PISTOL"],"range":"6\"","A":4,"BS":"5+","S":3,"AP":0,"D":1,"wargear_note":"opcional, qualquer modelo"}],
      "melee_weapons":[{"name":"Chitinous claws and teeth","keywords":["SUSTAINED HITS 1"],"range":"Melee","A":6,"WS":"5+","S":2,"AP":0,"D":1}],
      "abilities":[
        "Core: Deep Strike",
        "Faction: Synapse",
        "Chitinous Horrors: enquanto um inimigo estiver em Engagement Range desta unidade, o OC desse inimigo fica reduzido a metade"
      ],
      "defaultCount":2},
    {"name":"Neurogaunts","points":45,"source":"Wahapedia 11ª (dez. 2026) + registo oficial v1.7","verifiedAt":"2026-12-28","pointsSource":"MFM v1.7, consultado 2026-12-28","pointsBySize":{"11":45,"22":90},"keywords":["INFANTRY"],
      "stats":{"M":"6\"","T":3,"SV":"6+","W":1,"LD":"8+","OC":1},
      "ranged_weapons":[],
      "melee_weapons":[{"name":"Chitinous claws and teeth","range":"Melee","A":1,"WS":"4+","S":3,"AP":0,"D":1}],
      "abilities":[
        "Faction: Synapse",
        "Neurocytes: dentro do alcance de Synapse de outra unidade Tyranid (exceto outros Neurogaunts), esta unidade ganha a keyword Synapse",
        "Composição: 11 modelos (inclui 1 Neurogaunt Nodebeast)"
      ],
      "defaultCount":11},
    {"name":"Barbgaunts","points":50,"source":"Wahapedia 11ª (dez. 2026) + registo oficial v1.7","verifiedAt":"2026-12-28","pointsSource":"MFM v1.7, consultado 2026-12-28","pointsBySize":{"5":50,"10":100},"keywords":["INFANTRY"],
      "stats":{"M":"6\"","T":4,"SV":"4+","W":2,"LD":"8+","OC":1},
      "ranged_weapons":[{"name":"Barblauncher","keywords":["BLAST","HEAVY"],"range":"24\"","A":"D6","BS":"4+","S":5,"AP":0,"D":1}],
      "melee_weapons":[{"name":"Chitinous claws and teeth","range":"Melee","A":1,"WS":"4+","S":4,"AP":0,"D":1}],
      "abilities":[
        "Faction: Synapse",
        "Disruption Bombardment: 1 unidade INFANTRY inimiga atingida pelos ataques de tiro desta unidade (escolhida pelo atacante) tem -2 ao Move e aos rolls de Advance e Charge, até ao fim do próximo turno do adversário"
      ],
      "disruptedOnHit": "Disruption Bombardment: unidade inimiga atingida pelos ataques de tiro desta unidade tem -2 ao Move e aos rolls de Advance e Charge, até ao fim do próximo turno do adversário",
      "defaultCount":5}
  ]
};

// Data da última verificação dos dados (máximo de verifiedAt das datasheets) —
// mostrada no ecrã inicial como "Regras: versão de <data>".
const RULES_VERSION_DATE = Object.keys(RAW_UNITS).reduce((mx, f) => RAW_UNITS[f].reduce((m, u) => (u.verifiedAt && u.verifiedAt > m) ? u.verifiedAt : m, mx), "");

// ---------------------------------------------------------------------------
// Lista de facções — ponto único de verdade para tudo o que hoje dependia de
// "Space Marines"/"Orks" escritos à mão (buildLibrary, allDatasheets, cor de
// facção, filtro de unidades no setup). Uma 4ª facção no futuro só precisa de
// uma entrada aqui + os dados em RAW_UNITS — nenhum código extra.
// ---------------------------------------------------------------------------
const FACTIONS = [
  { key: "space_marines", label: "Space Marines", color: "var(--sm-red)" },
  { key: "orks", label: "Orks", color: "var(--ork-green)" },
  { key: "tyranids", label: "Tyranids", color: "var(--tyr-purple)" },
];
// Cor de facção para uso inline (badges, bordas) — null se a facção não
// estiver na lista (ex: "Mista", "—"), caso em que o elemento fica com o
// visual neutro por defeito já definido em CSS.
function factionAccent(faction) {
  const f = FACTIONS.find(x => x.label === faction);
  return f ? f.color : null;
}
function styleFactionBadge(elm, faction) {
  const c = factionAccent(faction);
  if (c) { elm.style.background = c; elm.style.borderColor = c; elm.style.color = "#fff"; }
}
function styleFactionLeftBorder(elm, faction) {
  const c = factionAccent(faction);
  if (c) elm.style.borderLeftColor = c;
}
function styleFactionTopBorder(elm, faction) {
  const c = factionAccent(faction);
  if (c) elm.style.borderTopColor = c;
}

// ---------------------------------------------------------------------------
// Normalização: cada datasheet passa a ter sempre um array `profiles`
// (grupos de alocação distintos). Só "Boyz" tem mais que um grupo.
// ---------------------------------------------------------------------------
function normalizeDatasheet(ds, faction) {
  let profiles;
  if (ds.multiProfile) {
    profiles = ds.multiProfile.map(p => ({ key: p.key, label: p.label, count: p.count, stats: Object.assign({}, p.stats) }));
  } else {
    profiles = [{ key: "main", label: ds.name, count: ds.defaultCount || 1, stats: Object.assign({}, ds.stats) }];
  }
  return Object.assign({}, ds, { faction, profiles });
}
function buildLibrary() {
  const lib = {};
  FACTIONS.forEach(f => { lib[f.key] = (RAW_UNITS[f.key] || []).map(d => normalizeDatasheet(d, f.label)); });
  return lib;
}
function allDatasheets(lib) { return FACTIONS.reduce((acc, f) => acc.concat(lib[f.key] || []), []); }
function findDatasheet(lib, name) { return allDatasheets(lib).find(d => d.name === name); }
function rangedWeaponsFor(instance) {
  const weapons = [];
  instance.datasheetNames.forEach(name => {
    const ds = findDatasheet(library, name);
    if (ds) ds.ranged_weapons.forEach(w => weapons.push(Object.assign({ sourceDatasheet: name }, w)));
  });
  return weapons;
}
function meleeWeaponsFor(instance) {
  const weapons = [];
  instance.datasheetNames.forEach(name => {
    const ds = findDatasheet(library, name);
    if (ds) ds.melee_weapons.forEach(w => weapons.push(Object.assign({ sourceDatasheet: name }, w)));
  });
  return weapons;
}
function weaponsForPhase(instance, phaseKey) {
  return phaseKey === "fight" ? meleeWeaponsFor(instance) : rangedWeaponsFor(instance);
}
// Grupo(s) do atacante que são "donos" desta arma (mesma datasheet de
// origem, weapon.sourceDatasheet) — para a maioria das unidades é só um
// grupo (ex: líder anexado, datasheet própria), mas datasheets com
// multiProfile (ex: Boyz: "boss_nob" + "boyz") têm VÁRIOS grupos com o
// mesmo datasheetName partilhando a mesma lista de armas, por isso soma-se
// o liveCount de todos, nunca só do primeiro que aparecer.
function attackingGroupsFor(attacker, weapon) {
  return attacker.groups.filter(g => g.datasheetName === weapon.sourceDatasheet);
}
// weapon.maxModels (opcional): algumas armas só vêm num nº fixo de modelos
// do grupo, independente de quantos estão vivos (ex: Intercessor Squad —
// só o sargento tem chainsword/grenade launcher; Vanguard Veteran Squad —
// só até 4 heavy bolt pistols, só 1 plasma pistol) — sem isto, a app
// sugeria sempre o grupo inteiro como "máximo de modelos com esta arma".
// ---- ENGAGED (Feature B) -------------------------------------------------
// engagedWithUnitId vive na unidade real (persiste com o jogo). Só o jogador
// sabe se está em Engagement Range — a app guarda a resposta e filtra armas.
function isCloseQuarters(w) { return hasKeyword(w, "CLOSE-QUARTERS") || hasKeyword(w, "PISTOL"); }
function weaponSourceIsMV(w) { return datasheetHasUnitKeyword(w.sourceDatasheet, "MONSTER") || datasheetHasUnitKeyword(w.sourceDatasheet, "VEHICLE"); }
function unitIsMV(u) { return targetHasUnitKeyword(u, "MONSTER") || targetHasUnitKeyword(u, "VEHICLE"); }
function engagedEnemyOf(attacker) {
  if (!attacker) return null;
  const real = findRealUnit(attacker.id);
  const id = real && real.engagedWithUnitId;
  if (!id) return null;
  const e = findInstance(id);
  return e && totalLive(e) > 0 ? e : null;
}
// Motivo pelo qual uma arma de TIRO não pode ser usada agora (null = pode).
// Engaged: não MONSTER/VEHICLE só usa [CLOSE-QUARTERS]. Não engaged: um
// modelo único (líder/character) não combina arma [CLOSE-QUARTERS] com não-CQ
// na mesma fase (mesmo mecanismo de "já usada" do weaponIdentity).
function weaponBlockedReason(attacker, weapon, phaseKey) {
  if (phaseKey !== "shooting" || !attacker || !weapon) return null;
  if (engagedEnemyOf(attacker)) {
    if (!isCloseQuarters(weapon) && !weaponSourceIsMV(weapon)) return "engaged: só armas [CLOSE-QUARTERS]";
    return null;
  }
  const owners = attackingGroupsFor(attacker, weapon);
  if (owners.reduce((sum, g) => sum + g.initialCount, 0) === 1) {
    const clash = weaponsForPhase(attacker, phaseKey).find(o => o.sourceDatasheet === weapon.sourceDatasheet && isWeaponUsed(attacker.id, o) && isCloseQuarters(o) !== isCloseQuarters(weapon));
    if (clash) return "este modelo já usou " + clash.name + " — não combina [CLOSE-QUARTERS] com outras armas na mesma fase";
  }
  return null;
}
function maxModelsAttacking(attacker, weapon) {
  const total = attackingGroupsFor(attacker, weapon).reduce((s, g) => s + g.liveCount, 0);
  if (typeof weapon.maxModels === "number") return Math.min(total, weapon.maxModels);
  // perModels: 1 arma por cada N modelos com que a unidade começou (ex: Grenade launcher, Big Shoota).
  if (typeof weapon.perModels === "number") {
    const initial = attackingGroupsFor(attacker, weapon).reduce((s, g) => s + g.initialCount, 0);
    return Math.min(total, Math.max(1, Math.floor(initial / weapon.perModels)));
  }
  // exceptPer: 1 em cada N modelos não tem esta arma (ex: o Nob dos Boyz não tem Shoota nem Slugga).
  if (typeof weapon.exceptPer === "number") {
    const initial = attackingGroupsFor(attacker, weapon).reduce((s, g) => s + g.initialCount, 0);
    return Math.min(total, initial - Math.floor(initial / weapon.exceptPer));
  }
  return total;
}
// ---- Turnos e efeitos com duração ------------------------------------------
// Índice do turno na batalha (0 = 1º turno da ronda 1). Quem começa fica em
// state.game.firstPlayerKey (por defeito o Jogador A, como sempre foi).
function firstPlayerKey() { return state.game.firstPlayerKey || "playerA"; }
function secondPlayerKey() { return firstPlayerKey() === "playerA" ? "playerB" : "playerA"; }
function turnIndex() { return (state.game.round - 1) * 2 + (state.game.activePlayerKey === firstPlayerKey() ? 0 : 1); }
function ownerKeyOf(unit) {
  if (!unit) return null;
  if (unit.owner) return unit.owner === "A" ? "playerA" : "playerB";
  return ["playerA", "playerB"].find(k => state.setup[k].units.some(u => String(u.id) === String(unit.id))) || null;
}
// unit.effects: [{ key, name, from, until, inv?, riled?, doctrine? }] — ativo enquanto from <= turno < until.
function activeEffects(unit) {
  const t = turnIndex();
  return ((unit && unit.effects) || []).filter(e => t >= e.from && t < e.until);
}
function addUnitEffect(unit, effect) {
  unit.effects = (unit.effects || []).filter(e => e.key !== effect.key).concat([effect]);
}
// Waaagh! (codex Orks 2026): War Cry deixa o exército "riled up" até ao fim do
// turno seguinte; a Intimidating Motivation do Warboss faz o mesmo a 1 unidade.
function isRiledUp(unit) {
  if (!unit || unit.faction !== "Orks") return false;
  const start = (state.game.warCry || {})[ownerKeyOf(unit)];
  const t = turnIndex();
  if (start != null && t >= start && t < start + 2) return true;
  return activeEffects(unit).some(e => e.riled);
}
// Synapse (Tyranids): +1 Strength em melee e battle-shock com 3D6 a quem está a
// 6" de um modelo SYNAPSE amigo. true/false quando a app sabe; null = perguntar.
function synapseStatus(unit, answer) {
  if (!unit || unit.faction !== "Tyranids") return false;
  if (unit.groups.some(g => g.liveCount > 0 && datasheetHasUnitKeyword(g.datasheetName, "SYNAPSE"))) return true;
  const key = ownerKeyOf(unit);
  const others = key ? state.setup[key].units.filter(u => String(u.id) !== String(unit.id)) : [];
  if (!others.some(u => u.groups.some(g => g.liveCount > 0 && datasheetHasUnitKeyword(g.datasheetName, "SYNAPSE")))) return false;
  return answer === true || answer === false ? answer : null;
}
function synapseKey(unit) { return phaseInstanceKey() + "-" + unit.id; }
// HAZARDOUS (11ª edição, core_rules_reference.md): depois de a unidade
// resolver TODOS os ataques desta arma, 1 hazard roll (1D6) — falha em
// 1-2. Cada falha inflige 1 mortal wound à UNIDADE (não só ao modelo que
// disparou); 3 mortal wounds por falha se TODOS os modelos da unidade
// forem MONSTER/VEHICLE. As mortal wounds são alocadas pela regra normal
// (06.02: não-character já ferido > não-character > character ferido >
// character) — nunca obrigatoriamente ao portador da arma — e nunca
// destroem um modelo diretamente, é sempre dano normal (respeita W e o
// dano já acumulado no modelo atual). Cada mortal wound é 1 instância
// separada (nunca um "pool" só), para poder passar ao próximo modelo/
// grupo se o atual morrer, tal como qualquer outra mortal wound.
function hazardousAllMV(realAttacker) {
  return realAttacker.groups.every(g => datasheetHasUnitKeyword(g.datasheetName, "MONSTER") || datasheetHasUnitKeyword(g.datasheetName, "VEHICLE"));
}
function applyHazardousMortalWounds(realAttacker, order, failCount, fnpSuccesses) {
  const mwPerFail = hazardousAllMV(realAttacker) ? 3 : 1;
  // Feel No Pain às mortal wounds do Hazardous (Bug B): cada sucesso evita 1 MW.
  let instances = Array(Math.max(0, failCount * mwPerFail - (fnpSuccesses || 0))).fill(1);
  const deadByGroup = {};
  (order && order.length ? order : realAttacker.groups.map(g => g.key)).forEach(key => {
    const g = realAttacker.groups.find(gr => gr.key === key);
    if (!g || instances.length === 0) return;
    const result = resolveGroupDamage(g, [], instances);
    g.liveCount = result.liveAfter;
    g.woundsRemainingOnCurrent = result.woundsLeftAfter;
    deadByGroup[key] = result.dead;
    instances = instances.slice(result.instancesConsumed);
  });
  return { mwTotal: failCount * mwPerFail - (fnpSuccesses || 0), mwRolled: failCount * mwPerFail, mwPerFail, deadByGroup };
}
function toHitValue(weapon, phaseKey) {
  return phaseKey === "fight" ? weapon.WS : weapon.BS;
}

// ---------------------------------------------------------------------------
// Core Stratagems (core_rules_reference.md secção 12) — só referência, a app
// nunca ativa um stratagem sozinha nem decide se é usado.
// ---------------------------------------------------------------------------
const STRATAGEMS = [
  { name: "Command Re-roll", cost: 1, phases: ["command", "movement", "shooting", "charge", "fight"],
    when: "Qualquer fase, logo depois de rolares um advance/charge/damage/hazard/hit/save/wound roll (ou nº de ataques de uma arma) para uma unidade amiga",
    effect: "Rerolas esse resultado (se forem vários dados, escolhes um; charge rolls rerolam-se sempre por inteiro)." },
  { name: "Epic Challenge", cost: 1, phases: ["fight"],
    when: "Fight phase, quando uma unidade CHARACTER amiga é escolhida para lutar",
    effect: "Um modelo CHARACTER dessa unidade ganha [PRECISION] nas armas de combate até ao fim da fase." },
  { name: "Insane Bravery", cost: 1, phases: ["command"],
    when: "Battle-shock step da tua Command phase, mesmo antes de rolares o teste",
    effect: "Esse battle-shock roll passa automaticamente.",
    note: "Só pode ser usado 1 vez por batalha." },
  { name: "Explosives", cost: 1, phases: ["shooting"],
    when: "A tua Shooting phase",
    effect: "Unidade amiga com keyword EXPLOSIVES/GRENADES, unengaged, elegível para disparar, que não avançou: escolhe um modelo com essa keyword, escolhe uma unidade inimiga unengaged a 8\" e visível, rola 6D6 — cada 4+ causa 1 mortal wound.",
    note: "Só unidades com keyword EXPLOSIVES ou GRENADES." },
  { name: "Crushing Impact", cost: 1, phases: ["charge"],
    when: "A tua Charge phase, logo depois de uma unidade MONSTER/VEHICLE terminar um charge",
    effect: "Escolhes a unidade inimiga engaged e um modelo teu engaged com ela; rolas dados = Toughness desse modelo — cada 1 causa 1 mortal wound à tua unidade, cada 5+ causa 1 mortal wound ao inimigo (máx. 6).",
    note: "Só unidades MONSTER/VEHICLE (os Wartrakks são MOUNTED: não contam)." },
  { name: "Rapid Ingress", cost: 1, phases: ["movement"],
    when: "Fim da Movement phase do adversário",
    effect: "Uma unidade amiga em strategic reserves (exceto AIRCRAFT) faz um ingress move.",
    note: "Não pode ser usado na 1ª ronda." },
  { name: "Smokescreen", cost: 1, phases: ["shooting"],
    when: "Início da Shooting phase do adversário",
    effect: "Unidade amiga com keyword SMOKE: até ao fim da fase, ataques contra ela (ou contra unidades que ela bloqueia visualmente) têm benefício de cover." },
  { name: "Fire Overwatch", cost: 1, phases: ["movement"],
    when: "Fim da Movement phase do adversário",
    effect: "Unidade amiga unengaged (exceto TITANIC) dispara em \"snap shooting\": só um alvo visível a 24\", só acerta com 6 não modificado, sem reroll de hits; depois não pode iniciar ações nessa fase." },
  { name: "Heroic Intervention", cost: 1, phases: ["charge"],
    when: "Fim da Charge phase do adversário",
    effect: "Unidade amiga unengaged a 12\" de um inimigo (VEHICLE só se for CHARACTER/WALKER) faz uma carga. Modo \"Leap to Defend\": só pode alvejar quem carregou nesta fase. Modo \"Into the Fray\" (+1CP): resultado de carga acima de 6 passa a 6, e pode alvejar qualquer inimigo a 6\"." },
  { name: "Counteroffensive", cost: 2, phases: ["fight"],
    when: "Fight step da fase de combate do adversário, logo depois de uma unidade inimiga resolver os ataques dela",
    effect: "Uma unidade amiga elegível para lutar ganha Fights First e tem de ser a próxima a lutar." },
];
function renderStratagemsCard(phaseKey) {
  const list = STRATAGEMS.filter(s => s.phases.includes(phaseKey));
  if (list.length === 0) return null;
  const card = el("div", { class: "card" });
  const key = "stratOpen" + phaseKey;
  const isOpen = !!state.ui[key];
  const toggle = el("h2", { text: "Stratagems desta fase (" + list.length + ") " + (isOpen ? "▲" : "▼"), style: "cursor:pointer;" });
  toggle.onclick = () => { state.ui[key] = !isOpen; render(); };
  card.appendChild(toggle);
  if (!isOpen) return card;
  card.appendChild(el("div", { class: "step-hint", text: "Referência do core_rules_reference.md — decides tu se e quando usar; a app nunca ativa nem escolhe por ti." }));
  list.forEach(s => {
    const item = el("div", { class: "unit-instance" });
    const head = el("div", { class: "row" });
    head.appendChild(el("b", { text: s.name }));
    head.appendChild(el("span", { class: "faction-badge", text: s.cost + "CP" }));
    item.appendChild(head);
    item.appendChild(el("div", { text: "Quando: " + s.when, style: "font-size:11px;color:var(--text-sec);margin-top:4px;" }));
    item.appendChild(el("div", { text: "Efeito: " + s.effect, style: "font-size:12px;margin-top:4px;" }));
    if (s.note) item.appendChild(el("div", { text: "Nota: " + s.note, style: "font-size:11px;color:var(--accent-text);margin-top:4px;" }));
    card.appendChild(item);
  });
  return card;
}

// Abilities "once per battle"/"once per battle round" (ex: Finest Hour,
// Rites of Battle do Captain) — campo estruturado por datasheet
// (onceAbilities), nunca texto livre. A app NUNCA tenta detetar sozinha
// quando uma destas dispara (ex: "unidade selecionada para lutar") nem
// aplica o efeito — só lembra que existem e deixa marcar "já usei", como
// pedido explicitamente (em vez de tentar automatizar cada Character).
// kind:"combat" -> mostrado no início da Fight phase; kind:"stratagem" ->
// mostrado junto aos Stratagems em qualquer fase (podem ser jogados nela).
function onceAbilitiesFor(instance, kind) {
  const results = [];
  instance.groups.forEach(g => {
    const ds = findDatasheet(library, g.datasheetName);
    (ds && ds.onceAbilities || []).forEach((ability, idx) => {
      if (ability.kind === kind) results.push({ ds, idx, ability });
    });
  });
  return results;
}
function onceAbilityKey(unit, ds, idx) { return unit.id + "|" + ds.name + "|" + idx; }
// scope "battle_round": só conta como "usada" se foi marcada NA ronda atual
// (ronda diferente = já pode voltar a usar-se); scope "battle": marcada
// uma vez, fica sempre usada até "Novo Jogo".
function isOnceAbilityUsed(key, ability) {
  const entry = state.game.onceAbilityUsed[key];
  if (!entry) return false;
  return ability.scope === "battle_round" ? entry.round === state.game.round : true;
}
function toggleOnceAbilityUsed(key, ability) {
  if (isOnceAbilityUsed(key, ability)) delete state.game.onceAbilityUsed[key];
  else state.game.onceAbilityUsed[key] = { round: state.game.round };
}
function renderOnceAbilitiesCard(kind, title) {
  const rows = [];
  allInstances().forEach(u => {
    onceAbilitiesFor(u, kind).forEach(r => rows.push(Object.assign({ unit: u }, r)));
  });
  if (rows.length === 0) return null;
  const card = el("div", { class: "card" });
  card.appendChild(el("h2", { text: title + " (" + rows.length + ")" }));
  card.appendChild(el("div", { class: "step-hint", text: "A app só lembra que estas abilities existem e o seu limite de utilização — decides tu se e quando compensa usá-las; a app nunca aplica o efeito sozinha." }));
  rows.forEach(({ unit, ds, idx, ability }) => {
    const key = onceAbilityKey(unit, ds, idx);
    const used = isOnceAbilityUsed(key, ability);
    const item = el("div", { class: "unit-instance" });
    const head = el("div", { class: "row" });
    head.appendChild(el("b", { text: unit.ownerName + " — " + unitLiveLabel(unit) }));
    head.appendChild(el("span", { class: "faction-badge", text: ability.scope === "battle" ? "1x/batalha" : "1x/ronda de batalha" }));
    item.appendChild(head);
    item.appendChild(el("div", { text: ability.text, style: "font-size:12px;margin-top:4px;" }));
    const label = el("label", { style: "display:flex;align-items:center;gap:6px;margin-top:6px;font-size:12px;cursor:pointer;" });
    const cb = el("input", { type: "checkbox" });
    cb.checked = used;
    cb.onchange = () => { toggleOnceAbilityUsed(key, ability); render(); };
    label.appendChild(cb);
    label.appendChild(document.createTextNode(used ? "Já usada" + (ability.scope === "battle_round" ? " nesta ronda" : " nesta batalha") : "Marcar como usada agora"));
    item.appendChild(label);
    card.appendChild(item);
  });
  return card;
}

// NEURAL DISRUPTION (Neurolictor): no Command phase do dono, escolhe uma
// unidade inimiga a 12" (distância física — o jogador escolhe) que testa
// Battle-shock. Perguntado uma vez por instância de Command phase.
function renderNeuralDisruptionCard() {
  const activeOwner = state.game.activePlayerKey === "playerA" ? "A" : "B";
  const src = allInstances().find(u => u.owner === activeOwner && totalLive(u) > 0 && u.datasheetNames.some(n => { const d = findDatasheet(library, n); return d && d.neuralDisruption; }));
  if (!src) return null;
  const key = phaseInstanceKey();
  if (state.game.neuralAskedInstance === key) return null;
  const card = el("div", { class: "card" });
  card.appendChild(renderRollerBadge("attacker", src.ownerName + " (" + unitLiveLabel(src) + ")", "Neural Disruption — no teu Command phase."));
  card.appendChild(el("div", { text: "🧠 Neural Disruption: escolhe uma unidade inimiga a 12\" do Neurolictor — essa unidade testa Battle-shock. É opcional.", style: "color:var(--gold);font-weight:600;font-size:13px;margin-bottom:8px;" }));
  const chosen = state.game.neuralTargetId;
  if (!chosen) {
    const sel = el("select");
    sel.appendChild(el("option", { value: "", text: "— escolher —" }));
    sel.appendChild(el("option", { value: "none", text: "Não usar este Command phase" }));
    allInstances().filter(u => u.owner !== activeOwner && totalLive(u) > 0).forEach(u => sel.appendChild(el("option", { value: u.id, text: u.ownerName + ": " + unitLiveLabel(u) })));
    sel.onchange = e => {
      const v = e.target.value;
      if (!v) return;
      if (v === "none") state.game.neuralAskedInstance = key; else state.game.neuralTargetId = v;
      render();
    };
    card.appendChild(sel);
  } else {
    const ru = findRealUnit(chosen);
    if (ru) card.appendChild(renderBattleshockRoll(ru, { rollKeySuffix: "-neural" }));
    const done = el("button", { class: "primary", text: "Concluir Neural Disruption →" });
    done.style.cssText = "width:100%;margin-top:8px;";
    done.onclick = () => { state.game.neuralAskedInstance = key; state.game.neuralTargetId = null; render(); };
    card.appendChild(done);
  }
  return card;
}

// Referência fixa da ordem de resolução da Fight Phase — só texto, a app
// nunca decide de quem é a vez nem quem já lutou. Aberta por defeito (ao
// contrário dos Stratagems) porque é consultada a toda a hora dentro da
// fase; o jogador pode fechá-la se achar repetitiva.
function renderFightSequenceCard() {
  const card = el("div", { class: "card" });
  const isOpen = state.ui.fightSequenceOpen !== false;
  const toggle = el("h2", { text: "Ordem de resolução da Fight Phase " + (isOpen ? "▲" : "▼"), style: "cursor:pointer;" });
  toggle.onclick = () => { state.ui.fightSequenceOpen = !isOpen; render(); };
  card.appendChild(toggle);
  if (!isOpen) return card;
  card.appendChild(el("div", { class: "step-hint", text: "Referência — a app não decide de quem é a vez, só lembra a regra para aplicares." }));
  [
    "1. Pile in (ambos os jogadores)",
    "2. Fights First — unidades que carregaram ou têm a ability, alternando entre jogadores, começa o jogador ativo",
    "3. Restantes unidades, alternando, começa quem NÃO jogou a última unidade da fase anterior",
    "4. Consolidate",
  ].forEach(text => card.appendChild(el("div", { class: "unit-instance", text, style: "font-size:13px;" })));
  return card;
}

// Notas curtas de keywords de arma sem cálculo automático associado —
// texto reaproveitado tal e qual do glossário do core_rules_reference.md
// (secção 10). Só informativo, nunca muda um cálculo nem pergunta nada.
// HEAVY não está aqui porque já tem o seu próprio sub-passo interativo
// (pergunta a condição e aplica o +1 automaticamente) — repeti-lo aqui
// seria um aviso duplicado.
const WEAPON_KEYWORD_NOTES = {
  "PRECISION": "Pode forçar o grupo de alocação a incluir um CHARACTER visível primeiro.",
  "ASSAULT": "Permite assault shooting mesmo depois de avançar.",
  "CLOSE-QUARTERS": "Permite close-quarters shooting; idêntico a [PISTOL].",
  "PSYCHIC": "Pode ignorar modificadores ao BS/WS e ao hit roll.",
  "TWIN-LINKED": "Pode re-rolar o wound roll.",
  "EXTRA ATTACKS": "Ataques adicionais a somar aos da arma principal.",
  // A app não modela cover nenhum (cobertura entra sempre pelo ajuste manual
  // do jogador ao save) — por isso não há nada para "ignorar" automaticamente
  // aqui, só o lembrete para não deixar o adversário aplicar +1 ao save por
  // estar coberto.
  "IGNORES COVER": "Esta arma ignora a cobertura — não apliques o −1 ao BS por o alvo estar coberto. Exceção: um alvo com Stealth mantém a cobertura.",
  "LANCE": "+1 ao wound roll se a unidade fez charge move neste turno.",
};
function weaponKeywordNotes(weapon) {
  return (weapon.keywords || [])
    .map(k => k.toUpperCase())
    .filter(k => WEAPON_KEYWORD_NOTES[k])
    .map(k => ({ keyword: k, text: WEAPON_KEYWORD_NOTES[k] }));
}

// ---------------------------------------------------------------------------
// Limite de miniaturas físicas da caixa Armageddon (23 Space Marines + 38 Orks)
// ---------------------------------------------------------------------------
const BOX_LIMITS = {
  "Captain with Relic Shield": 1, "Librarian": 1, "Chaplain with Jump Pack": 1, "Ancient": 1,
  "Intercessor Squad": 10, "Vanguard Veteran Squad with Jump Packs": 5,
  "Eradicator Squad with Heavy Bolters": 3, "Land Speeder": 1,
  // Uma caixa de cada, dito pelo utilizador a 30/12/2026.
  "Land Raider Redeemer": 1, "Redemptor Dreadnought": 1, "Eliminator Squad": 3,
  "Warboss": 1, "Bigboss": 1, "Bannernob": 1, "Painboy": 1, "Weirdboy": 1,
  "Boyz": 20, "Gretchin": 20, "Wartrakks": 2, "Big Mek Dakkarig": 1,
  // Orks do Micael; máximos dados pelo utilizador a 28/12/2026.
  "Nazdreg": 1, "Mek Gunz": 2, "Trukk": 1,
  // Tyranids — miniaturas físicas que o utilizador possui (confirmado com
  // ele; nunca assumir "sem limite" para uma facção nova sem perguntar).
  "Winged Tyranid Prime": 1, "Neurotyrant": 1, "Screamer-Killer": 1, "Psychophage": 1,
  "Von Ryan's Leapers": 3, "Termagants": 20, "Ripper Swarms": 2,
  "Neurogaunts": 11, "Barbgaunts": 5, "Haruspex": 1, "Exocrine": 1, "Neurolictor": 1, "Gargoyles": 10,
};
function unitsUsedCount(dsName) {
  let used = 0;
  [state.setup.playerA, state.setup.playerB].forEach(player => {
    player.units.forEach(u => u.groups.forEach(g => { if (g.datasheetName === dsName) used += g.initialCount; }));
  });
  return used;
}
function remainingCount(ds) {
  const limit = BOX_LIMITS[ds.name];
  if (limit === undefined) return Infinity;
  return limit - unitsUsedCount(ds.name);
}

// Tamanho ajustável de um esquadrão: perfis com count=1 (ex: Boss Nob) ficam
// sempre fixos a 1; o perfil "em massa" (count>1, ex: Boyz, Intercessors)
// escala com o campo de quantidade no picker. Datasheets sem perfil >1
// (characters solo, veículos) não são ajustáveis.
// Tamanhos de esquadrão oficiais (os da tabela de pontos).
function squadSizes(ds) {
  return Object.keys(ds.pointsBySize || ((ds.pointsTiers || [])[0] || {}).bySize || {}).map(Number).sort((a, b) => a - b);
}
function squadSizing(ds) {
  // Veículos que jogam 1 a 1 mas podem ir em esquadrão (Wartrakks, Mek Gunz) também são ajustáveis.
  const scalable = ds.profiles.find(p => p.count > 1) || (ds.profiles.length === 1 && squadSizes(ds).length > 1 ? ds.profiles[0] : null);
  const fixedTotal = ds.profiles.filter(p => p !== scalable).reduce((s, p) => s + p.count, 0);
  const defaultTotal = ds.profiles.reduce((s, p) => s + p.count, 0);
  return { scalable, fixedTotal, defaultTotal, adjustable: !!scalable };
}

// ---------------------------------------------------------------------------
// Fotos das unidades — o utilizador coloca as suas próprias fotos das
// miniaturas em demo/unit_photos/<slug>.jpg. Sem foto, mostra um placeholder
// discreto (nunca a arte oficial da datasheet — ver conversa sobre copyright).
// ---------------------------------------------------------------------------
function unitPhotoSlug(name) {
  return name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "");
}
const PLACEHOLDER_PHOTO = "data:image/svg+xml;utf8," + encodeURIComponent(
  '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 44 44">' +
  '<rect width="44" height="44" fill="#232426"/>' +
  '<path d="M22 10a7 7 0 100 14 7 7 0 000-14zM9 37c0-8 6-13 13-13s13 5 13 13" fill="none" stroke="#555" stroke-width="2"/>' +
  '</svg>'
);
const PHOTO_EXTENSIONS = ["jpg", "jpeg", "png", "webp"];
function renderUnitPhoto(ds) {
  const img = el("img", { class: "ds-photo" });
  const slug = "unit_photos/" + unitPhotoSlug(ds.name);
  let extIdx = 0;
  img.src = slug + "." + PHOTO_EXTENSIONS[extIdx];
  img.alt = ds.name;
  img.onerror = () => {
    extIdx += 1;
    if (extIdx < PHOTO_EXTENSIONS.length) img.src = slug + "." + PHOTO_EXTENSIONS[extIdx];
    else { img.onerror = null; img.src = PLACEHOLDER_PHOTO; }
  };
  return img;
}

// ---------------------------------------------------------------------------
// Input por voz (Web Speech API nativa, pt-PT) — alternativa aos contadores
// manuais de hits/wounds/saves falhados. Nunca aplica nada sem confirmação.
// ---------------------------------------------------------------------------
const PT_NUMBER_WORDS = {
  "zero": 0, "0": 0,
  "um": 1, "uma": 1, "1": 1,
  "dois": 2, "duas": 2, "2": 2,
  "tres": 3, "3": 3,
  "quatro": 4, "4": 4,
  "cinco": 5, "5": 5,
  "seis": 6, "6": 6,
  "sete": 7, "7": 7,
  "oito": 8, "8": 8,
  "nove": 9, "9": 9,
  "dez": 10, "10": 10,
};
function stripAccents(s) {
  const combiningMarks = new RegExp("[" + String.fromCharCode(768) + "-" + String.fromCharCode(879) + "]", "g");
  return s.normalize("NFD").replace(combiningMarks, "");
}
// Divide a frase reconhecida em números individuais (1-6 válidos; outros
// ficam marcados como inválidos em vez de serem descartados em silêncio).
function parseSpokenNumbers(transcript) {
  const tokens = stripAccents(transcript.toLowerCase())
    .split(/[\s,]+/)
    .map(t => t.trim())
    .filter(t => t.length > 0 && t !== "e");
  return tokens.map(raw => {
    const n = PT_NUMBER_WORDS[raw];
    const valid = n !== undefined && n >= 1 && n <= 6;
    return { raw, value: valid ? n : null, valid };
  });
}
function getSpeechRecognitionCtor() {
  return window.SpeechRecognition || window.webkitSpeechRecognition || null;
}

// ---------------------------------------------------------------------------
// Helpers de regras (core_rules_reference.md)
// ---------------------------------------------------------------------------
function parseThreshold(v) {
  if (v === undefined || v === null || v === "N/A") return null;
  if (typeof v === "number") return v;
  const m = String(v).match(/(\d+)/);
  return m ? parseInt(m[1], 10) : null;
}
function woundThreshold(s, t) {
  if (s >= t * 2) return 2;
  if (s > t) return 3;
  if (s === t) return 4;
  if (s * 2 <= t) return 6;
  return 5;
}
function parseDamage(d) {
  if (typeof d === "number") return { fixed: true, value: d };
  return { fixed: false, label: String(d) };
}
// Máximo fisicamente possível de um valor de dados tipo "D3", "D6", "D3+3".
// Para um número fixo devolve o próprio número. Usado para travar campos
// (hits/wounds/saves) num limite real em vez de deixar entrar qualquer valor.
function maxOfDiceNotation(v) {
  if (typeof v === "number") return v;
  const m = String(v).match(/^D(\d+)(?:\+(\d+))?$/i);
  if (!m) return null;
  return parseInt(m[1], 10) + (m[2] ? parseInt(m[2], 10) : 0);
}
function hasKeyword(weapon, kw) {
  return (weapon.keywords || []).some(k => k.toUpperCase().indexOf(kw.toUpperCase()) === 0);
}
// Lethal Hits condicional a ter carregado este turno é uma ability de
// UNIDADE (ex: Vanguard Assault), não uma keyword de arma — só se aplica a
// armas de combate (Fight Phase). Devolve o texto da ability (para mostrar
// tal e qual) ou null se não se aplicar.
function chargeLethalHitsAbility(weapon, phaseKey, attacker) {
  if (phaseKey !== "fight") return null;
  // Ability de UNIDADE: vale para todas as armas de combate da Attached unit
  // enquanto houver >=1 modelo vivo da datasheet que a dá (Bug F, regra 3).
  const names = attacker ? attacker.datasheetNames : [weapon.sourceDatasheet];
  for (const n of names) {
    const ds = findDatasheet(library, n);
    if (ds && ds.lethalHitsOnCharge && (!attacker || datasheetLiveInUnit(attacker, ds.name))) return ds.lethalHitsOnCharge;
  }
  return null;
}
// Aplica um ajuste manual a um threshold base "precisas de X+". O valor
// introduzido representa o modificador ao ROLL (igual à notação do jogo:
// "-1 to hit" = adjust -1), por isso o threshold sobe quando o modificador é
// negativo (é mais difícil acertar) e desce quando é positivo — daí a
// subtração. Resultado travado entre 2 (o melhor possível) e 7 (sentinela de
// "auto-falha", mesma convenção já usada para saves > 6).
function adjustedThreshold(base, adjust) {
  if (base === null || base === undefined) return null;
  return Math.max(2, Math.min(7, base - (adjust || 0)));
}
function thresholdText(t) {
  return t > 6 ? "auto-falha" : (t + "+");
}
// Linha explicativa do passo de Ferir: narra a comparação S vs T que a
// tabela oficial já usou para chegar ao limiar (core_rules_reference.md,
// Passo 2 — Wound Rolls) — mesma ordem de condições que woundThreshold(),
// nunca recalcula o limiar em si, só descreve o que já foi calculado. Se o
// limiar final (efeito de ANTI-X, ajuste manual ou aura) for diferente do
// puro S vs T, acrescenta a diferença em vez de reformular a frase toda.
function woundCompareText(s, t) {
  if (s >= t * 2) return "Strength " + s + " é o dobro ou mais de Toughness " + t + ": feres com 2+";
  if (s > t) return "Strength " + s + " é maior que Toughness " + t + ": feres com 3+";
  if (s === t) return "Strength " + s + " é igual a Toughness " + t + ": feres com 4+";
  if (s * 2 <= t) return "Toughness " + t + " é o dobro ou mais de Strength " + s + ": feres com 6+";
  return "Strength " + s + " é menor que Toughness " + t + ": feres com 5+";
}
// antiApplies/antiInfo (opcional): ANTI-X não é um "ajuste" ao limiar — é uma
// regra à parte (um wound roll não modificado ≥ Y é sempre critical wound,
// relevante para Devastating Wounds), por isso tem a sua própria cláusula,
// nunca a palavra "ajuste". Ajuste manual/auras continuam a somar-se por
// cima disso normalmente, se ainda mudarem o limiar final mostrado.
function woundExplainLine(weapon, targetT, effWoundThreshold, antiApplies, antiInfo) {
  const rawThreshold = woundThreshold(weapon.S, targetT);
  let line = woundCompareText(weapon.S, targetT);
  if (antiApplies) {
    line += "; ANTI-" + antiInfo.targetKeyword + " " + antiInfo.threshold + "+ → um " + antiInfo.threshold + "+ ou mais fere sempre (crítico)";
    const thresholdWithAntiOnly = Math.min(rawThreshold, antiInfo.threshold);
    if (effWoundThreshold !== thresholdWithAntiOnly) {
      const delta = thresholdWithAntiOnly - effWoundThreshold;
      line += ", ajuste " + (delta > 0 ? "+" : "") + delta + " → " + thresholdText(effWoundThreshold);
    }
  } else if (effWoundThreshold !== rawThreshold) {
    const delta = rawThreshold - effWoundThreshold; // positivo = ficou mais fácil
    line += ", ajuste " + (delta > 0 ? "+" : "") + delta + " → " + thresholdText(effWoundThreshold);
  }
  return line;
}
// Linha explicativa do passo de Salvar: narra Sv + AP e, se houver
// Invulnerable Save, qual dos dois é o usado (core_rules_reference.md,
// Passo 4 — "O AP nunca modifica o Invulnerable Save"). Recebe sv/ap/inv já
// resolvidos (inv já com a aura de InvSv, se aplicável) — os MESMOS valores
// que effSaveFor() usa, nunca uma segunda conta em paralelo.
// adjust (opcional): ajuste manual (cobertura, stratagems, etc.) — só à
// armour save, nunca à InvSv (core_rules_reference.md: "O AP nunca modifica
// o Invulnerable Save", e o mesmo princípio estende-se a outros
// modificadores da armour save). Piso de 2+ (um 1 natural falha sempre),
// sem limite de ±1 (essa regra é do BS/WS, não do save, na 11ª edição). Só
// menciona o ajuste na linha se ele realmente mudar o número (mesmo
// critério do woundExplainLine) — se ficar preso no piso de 2+, o ajuste
// não aparece porque não fez diferença nenhuma ao resultado.
function saveExplainLine(sv, apValue, inv, adjust) {
  const modified = sv + Math.abs(apValue || 0);
  const effModified = adjust ? Math.max(2, modified - adjust) : modified;
  let base = "Save " + sv + "+ com Armour Penetration " + (apValue || 0) + " → " + modified + "+";
  if (effModified !== modified) {
    base += ", ajuste " + (adjust > 0 ? "+" : "") + adjust + " → " + effModified + "+";
  }
  if (inv === null || inv === undefined) {
    return effModified > 6 ? base + ", não há save possível" : base;
  }
  if (inv < effModified) return base + "; Invulnerable Save " + inv + "+ não muda com o Armour Penetration → usa " + inv + "+";
  return base + "; melhor que o Invulnerable Save " + inv + "+ → usa " + effModified + "+";
}
// Nome completo de uma estatística abreviada, para mostrar por extenso nos
// passos do ciclo de ataque em vez de só "S", "T", "SV"... Mantido em
// inglês (nome oficial da keyword no jogo), o resto da app fica em
// português — a abreviatura original fica sempre entre parêntesis também.
const STAT_FULL_NAMES = {
  M: "Movement", S: "Strength", T: "Toughness", SV: "Save",
  InvSV: "Invulnerable Save", W: "Wounds", LD: "Leadership",
  OC: "Objective Control", A: "Attacks", BS: "Ballistic Skill",
  WS: "Weapon Skill", AP: "Armour Penetration", D: "Damage",
};
function statLabel(abbr) {
  return (STAT_FULL_NAMES[abbr] || abbr) + " (" + abbr + ")";
}
// Indica sempre, de forma visível, QUEM fisicamente rola os dados neste
// passo (atacante ou defensor) e PORQUÊ (que tipo de roll é) — para nunca
// haver dúvida de quem deve estar com o dado na mão.
function renderRollerBadge(role, rollerName, why) {
  const wrap = el("div", { class: "roller-badge " + role });
  const label = role === "attacker" ? "⚔️ Rola o ATACANTE" : "🛡️ Rola o DEFENSOR";
  wrap.appendChild(el("div", { class: "roller-who", text: label + (rollerName ? " — " + rollerName : "") }));
  if (why) wrap.appendChild(el("div", { class: "roller-why", text: why }));
  return wrap;
}
// Arma com Damage variável (D3, D6...): cada save falhado rola o SEU
// PRÓPRIO dado de dano — não um total partilhado. Pede um valor por
// instância (não uma soma), porque o excesso de UM save nunca se soma a
// outro (só o dano parcial no MESMO modelo, entre saves consecutivos,
// persiste — isso resolveGroupDamage já trata). MELTA (se houver) soma-se
// a cada instância automaticamente, não é preciso o jogador somar à mão.
// opts.instanceLabel (opcional, default "save falhado"): esta função é
// reaproveitada tanto para saves falhados normais como para critical
// wounds de Devastating Wounds (sem save nenhum) — o texto tem de dizer a
// coisa certa em cada caso, nunca "save" quando não há save envolvido.
function renderDamageInstancesCard(opts) {
  const label = opts.instanceLabel || "save falhado";
  const card = el("div", { class: "card" });
  if (opts.onBack) {
    const backBtn = el("button", { class: "small", text: "← Corrigir passo anterior" });
    backBtn.style.marginBottom = "10px";
    backBtn.onclick = opts.onBack;
    card.appendChild(backBtn);
  }
  card.appendChild(renderRollerBadge("attacker", opts.rollerName, "Roll de Dano — quanto dano cada " + label + " causa."));
  if (opts.count > 0) {
    card.appendChild(el("div", { class: "dice-call", text: "🎲 Lança " + opts.count + (opts.count === 1 ? " dado de dano (" : " dados de dano (") + opts.weaponD + ") — um por cada " + label + "." }));
  }
  if (opts.progressLabel) card.appendChild(el("div", { class: "step-hint", text: opts.progressLabel }));
  card.appendChild(el("h3", { text: (opts.groupLabel ? opts.groupLabel + " — " : "") + "Dano de cada " + label + " (arma com " + statLabel("D") + " variável: " + opts.weaponD + ")" }));
  const meltaNote = opts.meltaBonus ? (" MELTA já soma +" + opts.meltaBonus + " a cada um automaticamente, não incluas isso no valor abaixo.") : "";
  card.appendChild(el("div", { class: "step-hint", text: "Cada " + label + " rola o seu próprio dado de dano — não somes tudo num só número, introduz o resultado de cada rolo." + meltaNote }));
  const values = Array(opts.count).fill(1);
  values.forEach((v, i) => {
    const row = el("div", { class: "row" });
    row.style.marginBottom = "6px";
    row.appendChild(el("label", { text: label.charAt(0).toUpperCase() + label.slice(1) + " " + (i + 1) + (opts.maxPerRoll != null ? " (1–" + opts.maxPerRoll + ")" : "") + ":" }));
    const inp = el("input", { type: "number" });
    inp.style.width = "70px";
    inp.value = v; inp.min = "1";
    if (opts.maxPerRoll != null) inp.max = String(opts.maxPerRoll);
    inp.oninput = e => {
      let n = Math.max(1, parseInt(e.target.value) || 1);
      if (opts.maxPerRoll != null && n > opts.maxPerRoll) n = opts.maxPerRoll;
      values[i] = n;
    };
    row.appendChild(inp);
    card.appendChild(row);
  });
  const btn = el("button", { class: "primary", text: opts.confirmLabel || "Confirmar dano →" });
  btn.style.width = "100%"; btn.style.marginTop = "8px";
  btn.onclick = () => opts.onConfirm(values.map(v => v + (opts.meltaBonus || 0)));
  card.appendChild(btn);
  return card;
}
// Extrai o número X de uma keyword do tipo "SUSTAINED HITS 1", "RAPID FIRE 2",
// "CLEAVE 1", "MELTA 2" (com ou sem "+" colado ao número). BLAST não leva
// número nas datasheets reais (é sempre "+1 attack por cada 5 modelos");
// se a keyword aparecer sem dígito nenhum, assume-se X=1.
function keywordValue(weapon, prefix) {
  const kw = (weapon.keywords || []).find(k => k.toUpperCase().indexOf(prefix.toUpperCase()) === 0);
  if (!kw) return null;
  const m = kw.match(/(\d+)\+?\s*$/);
  return m ? parseInt(m[1], 10) : 1;
}
// "ANTI-INFANTRY 4+" -> {targetKeyword:"INFANTRY", threshold:4}
function parseAntiKeyword(weapon) {
  const kw = (weapon.keywords || []).find(k => k.toUpperCase().indexOf("ANTI-") === 0);
  if (!kw) return null;
  const m = kw.match(/^ANTI-([A-Z\- ]+?)\s+(\d+)\+?$/i);
  if (!m) return null;
  return { targetKeyword: m[1].trim().toUpperCase(), threshold: parseInt(m[2], 10) };
}
// Keywords de TIPO de unidade (INFANTRY, VEHICLE, CHARACTER...) vêm do campo
// "keywords" da datasheet (não confundir com weapon.keywords) — usado só
// para confirmar automaticamente se ANTI-X se aplica a um alvo, nunca para
// decidir regras de combate.
function datasheetHasUnitKeyword(datasheetName, kw) {
  const ds = findDatasheet(library, datasheetName);
  if (!ds || !ds.keywords) return false;
  return ds.keywords.map(k => k.toUpperCase()).includes(kw.toUpperCase());
}
function targetHasUnitKeyword(target, kw) {
  return target.groups.some(g => datasheetHasUnitKeyword(g.datasheetName, kw));
}
// Overlapping Detonations (Eradicator Squad) e semelhantes: concede uma
// keyword de arma condicional a uma keyword de UNIDADE do alvo — a app já
// sabe a datasheet do alvo confirmado, por isso decide isto sozinha (ao
// contrário de HEAVY/Lethal Hits/Synapse, que dependem de algo físico só o
// jogador sabe). Devolve o weapon tal como está se não houver nenhuma
// condição estruturada aplicável, ou uma cópia com a keyword extra incluída.
// Overlapping Detonations dá BLAST X contra alvos que NÃO são MONSTER/
// VEHICLE (a regra real é o oposto do que a app tinha antes — corrigido).
// Soma um bónus fixo a um valor de Strength/Damage que tanto pode ser um
// número (ex: 1) como notação de dados (ex: "D3", "D6+1") — usado pelo
// Waaagh! Energy do Weirdboy, que escala S/D com o tamanho do esquadrão.
function addToDiceOrNumber(value, bonus) {
  if (!bonus) return value;
  if (typeof value === "number") return value + bonus;
  const m = String(value).match(/^(D\d+)(?:\+(\d+))?$/i);
  if (m) return m[1] + "+" + ((parseInt(m[2] || "0", 10)) + bonus);
  return value;
}
// Might Is Right (Warboss): se a unidade fez charge move este turno
// (c.chargedThisTurn, perguntado antes dos hits), os ataques melee DESTE
// modelo — só as armas da datasheet que tem chargeBonus — ganham +A e +S.
function chargeBonusWeapon(weapon, c, phaseKey, attacker) {
  if (!weapon || phaseKey !== "fight" || c.chargedThisTurn !== true) return weapon;
  // Vanguard Assault: +1 A aos ataques melee da UNIDADE (inclui o líder anexado).
  const unitCharge = attacker ? meleeAttacksOnChargeFor(attacker) : null;
  if (unitCharge) weapon = Object.assign({}, weapon, { A: addToDiceOrNumber(weapon.A, unitCharge.value) });
  const ds = findDatasheet(library, weapon.sourceDatasheet);
  const cb = ds && ds.chargeBonus;
  if (!cb) return weapon;
  return Object.assign({}, weapon, { A: addToDiceOrNumber(weapon.A, cb.attacks || 0), S: addToDiceOrNumber(weapon.S, cb.strength || 0) });
}
function meleeAttacksOnChargeFor(attacker) {
  const ds = attacker.datasheetNames.map(n => findDatasheet(library, n)).find(d => d && d.meleeAttacksOnCharge && datasheetLiveInUnit(attacker, d.name));
  return ds ? ds.meleeAttacksOnCharge : null;
}
// Efeitos de melee que dependem do atacante e não do charge: Finest Hour do
// Captain (se foi usado nesta ativação) e o +1 Strength de Synapse.
function meleeStateWeapon(attacker, weapon, phaseKey) {
  if (!attacker || !weapon || phaseKey !== "fight") return weapon;
  let w = weapon;
  const ds = findDatasheet(library, w.sourceDatasheet);
  const fh = ds && (ds.onceAbilities || []).find(a => a.effect === "finestHour");
  if (fh && (state.game.ammoRuntChoice || {})[phaseInstanceKey() + "-" + attacker.id + "-" + ds.name] === "yes") {
    w = grantWeaponKeyword(Object.assign({}, w, { A: addToDiceOrNumber(w.A, fh.value) }), "DEVASTATING WOUNDS", null);
  }
  if (synapseStatus(attacker, (state.game.synapseNear || {})[synapseKey(attacker)]) === true) {
    w = Object.assign({}, w, { S: addToDiceOrNumber(w.S, 1) });
  }
  if (activeEffects(attacker).some(e => e.key === "warpath")) w = grantWeaponKeyword(w, "PSYCHIC", null);
  return w;
}
function hailKey(attacker) { return phaseInstanceKey() + "-" + attacker.id + "-hail"; }
// Efeitos de datasheet que alteram a ARMA e que a app sabe aplicar sozinha
// (ou com a resposta já registada): Alpha Warrior (Winged Tyranid Prime:
// as armas da unidade têm SUSTAINED HITS 1), Blitz Dem Gitz (Big Mek
// Dakkarig: Blitzkannon +6 A contra alvos que NÃO sejam MONSTER/VEHICLE) e
// Hail of Bolts (Intercessor Squad: +2 A nos Bolt rifles contra o alvo
// escolhido pelo jogador, perguntado no ciclo de ataque).
// Acrescenta (ou reforça) uma keyword de arma com valor numérico opcional,
// mantendo sempre o maior valor já presente em vez de somar.
function grantWeaponKeyword(w, keyword, value) {
  const existing = keywordValue(w, keyword);
  if (existing != null && (value == null || existing >= value)) return w; // já tem igual ou maior
  const kws = (w.keywords || []).filter(k => k.toUpperCase().indexOf(keyword.toUpperCase()) !== 0);
  const text = value != null ? (keyword + " " + Math.max(existing || 0, value)) : keyword;
  return Object.assign({}, w, { keywords: kws.concat([text]) });
}
// O alvo está a 12" ou menos? true/false quando a arma ou outra resposta já o diz; null = perguntar.
function within12(w, c) {
  const range = parseInt(w.range, 10);
  if (range <= 12) return true;
  const half = keywordValue(w, "RAPID FIRE") !== null ? c.rapidFireHalfRange : keywordValue(w, "MELTA") !== null ? c.meltaHalfRange : null;
  if (half === true && range / 2 <= 12) return true;
  if (half === false && range / 2 >= 12) return false;
  return c.within12 === true || c.within12 === false ? c.within12 : null;
}
function auraAdjustedWeapon(attacker, weapon, target) {
  let w = weapon;
  for (const name of attacker.datasheetNames) {
    const ds = findDatasheet(library, name);
    if (!ds) continue;
    // Bug (01/10/2026): ability de LÍDER que concede uma keyword de arma a TODOS
    // os modelos da unidade que lidera ("weapons equipped by models in that
    // unit have the [X] ability") — mecanismo genérico, não específico do
    // Winged Tyranid Prime (campo `weaponKeywordAura`). Vale para armas de
    // tiro E de combate, de QUALQUER datasheet dentro da Attached Unit
    // (inclusive as do próprio líder), enquanto este estiver vivo e a
    // liderar (leadingOnly) — nunca sozinho. Se a arma já tiver a keyword
    // com valor maior, mantém-se o maior (nunca soma).
    // Auditoria 01/10/2026 (fonte BSData 11ª, textos "weapons equipped by models
    // in that unit have [X]"): dos líderes/characters da app, só o Winged
    // Tyranid Prime (Alpha Warrior) tem esta ability. Captain (Finest Hour,
    // Rites of Battle), Librarian (Mental Fortress, Psychic Hood), Chaplain
    // (Litany of Hate, Exhortation of Rage), Ancient (Unbreakable Duty,
    // Astartes Banner), Warboss (Might Is Right, Boss' Ammo Runt), Bigboss
    // (Sumfin' to Prove), Bannernob (Waaagh! Banner), Painboy (Crude Surgery),
    // Weirdboy (Waaagh! Energy) e Neurotyrant (Node Lash, Neuroloids) não
    // concedem keyword de arma à unidade — não implementar nada para eles sem
    // o Gonçalo confirmar o texto exato da datasheet.
    const wka = ds.weaponKeywordAura;
    if (wka && (!wka.meleeOnly || w.range === "Melee") && !leadingBlocked(attacker, ds, "weaponKeywordAura") && datasheetLiveInUnit(attacker, ds.name)) {
      w = grantWeaponKeyword(w, wka.keyword, wka.value);
    }
    // Even More Dakka (Big Mek Dakkarig): riled up → [SUSTAINED HITS 1] nas armas de tiro.
    if (ds.sustainedWhenRiled && w.range !== "Melee" && w.sourceDatasheet === ds.name && isRiledUp(attacker)) {
      w = grantWeaponKeyword(w, "SUSTAINED HITS", ds.sustainedWhenRiled);
    }
    // Wrath of the Machine Spirit (Land Raider): [DEVASTATING WOUNDS] a 12" ou menos, exceto contra MONSTER/VEHICLE.
    if (target && ds.devWithin12 && w.range !== "Melee" && w.sourceDatasheet === ds.name && !unitIsMV(target) && within12(w, state.cycle) === true) {
      w = grantWeaponKeyword(w, "DEVASTATING WOUNDS", null);
    }
    const bv = ds.attacksBonusVsNonMV;
    if (target && bv && bv.weapon === w.name && w.sourceDatasheet === ds.name && !unitIsMV(target)) {
      w = Object.assign({}, w, { A: addToDiceOrNumber(w.A, bv.attacks) });
    }
    const hb = ds.hailOfBolts;
    // Regra 3 (Bug F): vale para os Bolt rifles de QUALQUER parte da unidade
    // enquanto houver >=1 modelo vivo da datasheet que dá a ability.
    if (target && hb && hb.weapon === w.name && datasheetLiveInUnit(attacker, ds.name)) {
      const ch = (state.game.hailChoice || {})[hailKey(attacker)];
      if (ch && ch.chosen != null && String(ch.chosen) === String(target.id)) w = Object.assign({}, w, { A: addToDiceOrNumber(w.A, hb.attacks) });
    }
  }
  return w;
}
function conditionalWeaponKeywords(attacker, weapon, target) {
  if (!attacker || !weapon) return weapon;
  return conditionalWeaponKeywordsBase(attacker, auraAdjustedWeapon(attacker, weapon, target), target);
}
function conditionalWeaponKeywordsBase(attacker, weapon, target) {
  if (!attacker || !weapon) return weapon;
  for (const name of attacker.datasheetNames) {
    const ds = findDatasheet(library, name);
    // Overlapping Destruction: [BLAST X] contra a unidade escolhida, seja ela qual for.
    const anyBlast = ds && ds.conditionalBlast;
    if (target && anyBlast && anyBlast.weapon === weapon.name && !hasKeyword(weapon, "BLAST")) {
      return Object.assign({}, weapon, { keywords: (weapon.keywords || []).concat(["BLAST " + anyBlast.value]) });
    }
    const cond = ds && ds.conditionalBlastVsMonsterVehicle;
    if (target && cond && cond.weapon === weapon.name && !hasKeyword(weapon, "BLAST")) {
      if (!targetHasUnitKeyword(target, "MONSTER") && !targetHasUnitKeyword(target, "VEHICLE")) {
        return Object.assign({}, weapon, { keywords: (weapon.keywords || []).concat(["BLAST " + cond.value]) });
      }
    }
    // Waaagh! Energy (Weirdboy): S/D da 'Eadbanger escalam com o Nº de
    // modelos VIVOS da unidade Boyz que lidera, na MESMA ativação (não do
    // alvo) — por isso lê attacker.groups, nunca target. A 10+ modelos
    // ganha também [HAZARDOUS] (arma deixa de ser "segura" de sobrecarregar).
    const scaling = ds && ds.scalingWeaponByLedSquad;
    if (scaling && scaling.weapon === weapon.name) {
      // Soma TODOS os grupos dessa datasheet (não só o primeiro) — datasheets
      // multiProfile como Boyz têm vários grupos (boss_nob + boyz) com o
      // mesmo datasheetName; usar .find() só apanharia o primeiro perfil
      // (ex: só o Boss Nob, 1 modelo) e nunca escalaria a arma.
      const models = attacker.groups.filter(g => g.datasheetName === scaling.ledDatasheet).reduce((s, g) => s + g.liveCount, 0);
      const steps = Math.floor(models / scaling.perModels);
      if (steps > 0 || models >= (scaling.hazardousAtModels || Infinity)) {
        const extraKeywords = (models >= (scaling.hazardousAtModels || Infinity) && !hasKeyword(weapon, "HAZARDOUS"))
          ? (weapon.keywords || []).concat(["HAZARDOUS"]) : weapon.keywords;
        return Object.assign({}, weapon, {
          S: addToDiceOrNumber(weapon.S, steps * (scaling.sBonusPer || 0)),
          D: addToDiceOrNumber(weapon.D, steps * (scaling.dBonusPer || 0)),
          keywords: extraKeywords,
        });
      }
    }
  }
  return weapon;
}
// Feel No Pain é uma ability de UNIDADE (não de arma) — texto livre no campo
// "abilities" da datasheet, ex: "Dok's Toolz: Feel No Pain 5+". Procura em
// TODOS os grupos do alvo (um líder anexado como o Painboy propaga a
// ability à unidade toda enquanto estiver junto dela).
function findFeelNoPain(abilities) {
  if (!abilities) return null;
  for (const a of abilities) {
    const m = a.match(/Feel No Pain (\d+)\+/i);
    if (m) return { value: parseInt(m[1], 10), label: a };
  }
  return null;
}
// fnpCondition (opcional, campo estruturado na datasheet): algumas Feel No
// Pain só se aplicam sob uma condição (ex: Librarian só "vs ataques
// psíquicos", Ancient só "perto de objetivo ou a 6\" do centro") — sem isto,
// a regex genérica acima aplicava-as sempre, incondicionalmente (bug real,
// não só uma feature em falta). type:"weapon_keyword" é verificável sozinha
// pela app (a arma atacante já é conhecida); type:"ask" é uma condição
// física que só o jogador sabe, perguntada uma vez por ataque.
// (Nenhuma datasheet 11ª usa fnpAura neste momento — o Hyper Regeneration do
// Psychophage não existe na 11ª + errata; o mecanismo mantém-se e é testado
// injetando o campo em memória.) fnpAura: aura de Feel No Pain a
// OUTRAS unidades amigas dentro de X" — ao contrário do InvSv aura (que só
// propaga dentro da MESMA Attached Unit, sempre "juntos" por definição),
// isto depende de posição física entre unidades diferentes, que a app não
// pode confirmar sozinha. Por isso vira sempre uma condição "ask" (mesmo
// padrão do Unbreakable Resolve do Ancient), nunca aplicada sem perguntar.
function fnpAuraSourcesFor(target) {
  const playerKey = target.owner === "A" ? "playerA" : "playerB";
  const sources = [];
  // "Hyper Regeneration" só afeta unidades Tyranids amigas — respeitar essa
  // restrição de facção, não só "do mesmo jogador" (a app é genérica e
  // suporta exércitos mistos noutros cenários).
  if (target.faction !== "Tyranids") return sources;
  (state.setup[playerKey] ? state.setup[playerKey].units : []).forEach(u => {
    if (String(u.id) === String(target.id) || u.faction !== "Tyranids") return;
    u.groups.forEach(g => {
      const ds = findDatasheet(library, g.datasheetName);
      if (ds && ds.fnpAura) sources.push({ unit: u, ds, aura: ds.fnpAura });
    });
  });
  return sources;
}
function feelNoPainFor(target) {
  let best = null;
  target.groups.forEach(g => {
    const ds = findDatasheet(library, g.datasheetName);
    const fnp = ds && !leadingBlocked(target, ds, "fnp") && findFeelNoPain(ds.abilities);
    // fnpScope: "model" = só ESTE modelo (ex: Ancient: "this model has FNP
    // 4+") — aplica-se apenas ao dano alocado a este grupo; "unit"/omitido =
    // a unidade toda (ex: Psychic Hood: "models in that unit").
    if (fnp && (!best || fnp.value < best.value)) best = Object.assign({}, fnp, { condition: ds.fnpCondition || null, sourceDatasheet: ds.name, groupKeys: ds.fnpScope === "model" ? [g.key] : null });
  });
  fnpAuraSourcesFor(target).forEach(({ unit, ds, aura }) => {
    if (!best || aura.value < best.value) {
      best = {
        value: aura.value,
        label: ds.name + ": Feel No Pain " + aura.value + "+ a unidades amigas a " + aura.range + "\" (" + unit.label + ")",
        sourceDatasheet: ds.name,
        condition: { type: "ask", question: "Esta unidade está a " + aura.range + "\" ou menos de " + unit.label + " neste momento?" },
      };
    }
  });
  return best;
}
// Algumas abilities de UNIDADE dão Invulnerable Save a toda a unidade (ex:
// Bannernob "Waaagh! Banner: unit has 5+ InvSv") — não só ao modelo que já
// tem InvSV na própria datasheet. Mesmo princípio do Feel No Pain acima:
// procura em TODOS os grupos do alvo, porque um líder/support anexado
// propaga a ability à unidade toda enquanto estiver junto dela.
function findInvSvAura(abilities) {
  if (!abilities) return null;
  for (const a of abilities) {
    const m = a.match(/unit has (\d+)\+\s*InvSv/i);
    if (m) return { value: parseInt(m[1], 10), label: a };
  }
  return null;
}
function invSvAuraFor(target) {
  let best = null;
  target.groups.forEach(g => {
    const ds = findDatasheet(library, g.datasheetName);
    const aura = ds && (typeof ds.invSvAura === "number"
      ? (leadingBlocked(target, ds, "invSvAura") ? null : { value: ds.invSvAura, label: ds.name + ": Invulnerable Save " + ds.invSvAura + "+ à unidade" })
      : findInvSvAura(ds.abilities));
    if (aura && (!best || aura.value < best.value)) best = aura;
  });
  if (isRiledUp(target) && (!best || best.value > 5)) best = { value: 5, label: "Waaagh! (riled up): Invulnerable Save 5+" };
  activeEffects(target).forEach(e => { if (e.inv && (!best || e.inv < best.value)) best = { value: e.inv, label: e.name + ": Invulnerable Save " + e.inv + "+ à unidade" }; });
  return best;
}
// ---- Bug F (regra de Leader, 11ª; fonte Tabletop Battles — confirmar no PDF
// oficial 19.04) -------------------------------------------------------------
// 1. Leader/Support numa Attached unit contam SEMPRE como "a liderar" enquanto
//    estiverem vivos, mesmo sem escolta viva.
// 2. Leader não anexado (sozinho): as abilities "while leading" não se aplicam
//    (campo leadingOnly da datasheet lista os efeitos estruturados afetados).
// 3. Abilities de qualquer parte da Attached unit beneficiam todos os modelos
//    enquanto houver >=1 modelo vivo da datasheet que as dá.
function isLeadingInUnit(instance, ds) {
  return !!instance && instance.groups.some(g => (g.key === "leader" || g.key === "support") && g.datasheetName === ds.name && g.liveCount > 0);
}
function leadingBlocked(instance, ds, field) {
  return !!ds && (ds.leadingOnly || []).includes(field) && !isLeadingInUnit(instance, ds);
}
function datasheetLiveInUnit(instance, dsName) {
  return !!instance && instance.groups.some(g => g.datasheetName === dsName && g.liveCount > 0);
}
// Bónus numérico de UNIDADE, permanente e incondicional (ex: Might Is Right
// do Warboss: meleeHitBonus 1; Litany of Hate do Chaplain: meleeWoundBonus
// 1) — mesmo princípio do InvSv aura (procura em TODOS os grupos, porque um
// líder anexado propaga a ability à unidade toda), mas por campo
// estruturado em vez de regex sobre texto, já que não há um padrão comum
// de wording entre estas abilities. Sem condição nenhuma (ao contrário de
// HEAVY ou de uma aura de alcance) — por isso aplica-se sempre sozinho.
function unitAuraBonus(instance, field) {
  if (!instance) return 0;
  let best = 0;
  instance.groups.forEach(g => {
    const ds = findDatasheet(library, g.datasheetName);
    if (ds && typeof ds[field] === "number" && ds[field] > best && !leadingBlocked(instance, ds, field)) best = ds[field];
  });
  return best;
}
// Reduz deadByGroup com sucessos de Feel No Pain, um por um, seguindo a
// ordem de alocação (cada sucesso cancela 1 morte já calculada).
function applyFeelNoPain(deadByGroup, order, successes) {
  const result = Object.assign({}, deadByGroup);
  let remaining = successes;
  order.forEach(key => {
    if (remaining <= 0) return;
    const cur = result[key] || 0;
    const cancel = Math.min(cur, remaining);
    result[key] = cur - cancel;
    remaining -= cancel;
  });
  return result;
}
// RAPID FIRE X / CLEAVE X / BLAST X só se aplicam depois de o jogador
// confirmar uma condição física da mesa (alcance, contagem de modelos do
// alvo) — a app nunca decide essa condição sozinha, só soma o bónus depois.
// modelsAttacking (opcional, default 1): RAPID FIRE X é "dentro de metade
// do alcance, +X dados de ataque" — por MODELO atacante (core_rules_
// reference.md), por isso o bónus escala com quantos modelos disparam esta
// arma. BLAST X e CLEAVE X (24.05/24.06) somam-se também a CADA arma ("each time
// you gather attack dice for a [BLAST] weapon"), por isso escalam igual.
function computeAttacksBonus(weapon, c, modelsAttacking) {
  let bonus = c.abilityAttacksAdjust || 0;
  const rapidFireX = keywordValue(weapon, "RAPID FIRE");
  const cleaveX = keywordValue(weapon, "CLEAVE");
  const blastX = keywordValue(weapon, "BLAST");
  if (rapidFireX !== null && c.rapidFireHalfRange === true) bonus += rapidFireX * (modelsAttacking || 1);
  if (cleaveX !== null && c.blastCleaveModels != null) bonus += Math.floor(c.blastCleaveModels / 5) * cleaveX * (modelsAttacking || 1);
  if (blastX !== null && c.blastCleaveModels != null) bonus += Math.floor(c.blastCleaveModels / 5) * blastX * (modelsAttacking || 1);
  return bonus;
}
function computeDamageBonus(weapon, c) {
  const meltaX = keywordValue(weapon, "MELTA");
  return (meltaX !== null && c.meltaHalfRange === true) ? meltaX : 0;
}
function attacksBonusLabel(weapon, c, modelsAttacking) {
  const parts = [];
  const rapidFireX = keywordValue(weapon, "RAPID FIRE");
  const cleaveX = keywordValue(weapon, "CLEAVE");
  const blastX = keywordValue(weapon, "BLAST");
  if (rapidFireX !== null && c.rapidFireHalfRange === true) {
    parts.push("Rapid Fire " + rapidFireX + ((modelsAttacking || 1) > 1 ? " × " + modelsAttacking + " modelos" : ""));
  }
  const perWeapon = (modelsAttacking || 1) > 1 ? " × " + modelsAttacking + " modelos" : "";
  if (cleaveX !== null && c.blastCleaveModels != null) parts.push("Cleave " + cleaveX + perWeapon);
  if (blastX !== null && c.blastCleaveModels != null) parts.push("Blast " + blastX + perWeapon);
  if (c.abilityAttacksAdjust) parts.push("ability " + (c.abilityAttacksAdjust > 0 ? "+" : "") + c.abilityAttacksAdjust);
  return parts.join(", ");
}
// Perguntas prévias (ecrã de escolha da arma) exigidas por estas keywords —
// usado para saber se falta responder a alguma antes de iniciar o ciclo.
function weaponPreCycleQuestionsAnswered(weapon, c) {
  if (keywordValue(weapon, "RAPID FIRE") !== null && c.rapidFireHalfRange === null) return false;
  if (keywordValue(weapon, "MELTA") !== null && c.meltaHalfRange === null) return false;
  if ((keywordValue(weapon, "CLEAVE") !== null || keywordValue(weapon, "BLAST") !== null) && c.blastCleaveModels === null) return false;
  return true;
}
let uidCounter = 1;
const nextId = () => uidCounter++;
function el(tag, props, children) {
  const e = document.createElement(tag);
  if (props) for (const k in props) {
    if (k === "class") e.className = props[k];
    else if (k === "text") e.textContent = props[k];
    else if (k === "html") e.innerHTML = props[k];
    else if (k.indexOf("on") === 0 && typeof props[k] === "function") e[k] = props[k];
    else e.setAttribute(k, props[k]);
  }
  (children || []).forEach(c => { if (c) e.appendChild(c); });
  return e;
}

// ---------------------------------------------------------------------------
// Estado global
// ---------------------------------------------------------------------------
const library = buildLibrary();
const PHASES = [
  { key: "command", label: "Command" },
  { key: "movement", label: "Movement" },
  { key: "shooting", label: "Shooting" },
  { key: "charge", label: "Charge" },
  { key: "fight", label: "Fight" },
];
const state = {
  tab: "setup",
  setup: {
    playerA: { name: "", units: [], cp: 0 },
    playerB: { name: "", units: [], cp: 0 },
    missionText: "",
    deploymentText: "",
  },
  cycle: emptyCycle(),
  ui: { pickerOpenA: false, pickerOpenB: false, pickerFactionA: "all", pickerFactionB: "all" },
  // Histórico de ataques resolvidos (mais recente primeiro) — só para
  // consulta na tab "Estado do Jogo", nunca usado em cálculos.
  attackLog: [],
  game: {
    round: 1,
    activePlayerKey: "playerA",
    phase: "command",
    ended: false,
    checklist: {},
    battleshockRolls: {},
    // Synapse (Tyranids): unidade a 6" ou menos de uma fonte de Synapse
    // testa Battleshock com 3D6 em vez de 2D6 — a app nunca sabe posições
    // físicas, por isso pergunta e guarda a resposta aqui por unidade.
    battleshockSynapse: {},
    advanceRoll: { unitId: "", die: null },
    chargeRoll: { unitId: "", dice: [] },
    // Log de pontuação: entradas livres por jogador (descrição + VP),
    // editáveis/apagáveis — a app só soma, nunca julga se a missão foi
    // cumprida. Secundárias táticas (secretas) entram só por aqui, nunca
    // no Setup.
    score: { playerA: [], playerB: [] },
    // Unidades que já "terminaram" a ativação numa dada instância de fase
    // (Shooting/Fight) — chave "ronda-jogadorAtivo-fase" -> [ids]. Assim
    // navegar para trás/frente com Recuar/Avançar dentro da MESMA instância
    // não perde a marcação, mas uma nova ronda ou a próxima vez que esse
    // jogador chegar a essa fase começa sempre limpa (chave diferente).
    actedByPhaseInstance: {},
    // Armas já usadas por uma unidade dentro da ativação atual — chave
    // "ronda-jogadorAtivo-fase-idDaUnidade" -> [armas]. Cada arma dispara/
    // luta uma vez por fase (nenhuma das 17 unidades da Armageddon tem
    // regra que permita repetir a mesma arma na mesma fase).
    usedWeaponsByUnit: {},
    // Abilities "once per battle"/"once per battle round" (ex: Finest Hour,
    // Rites of Battle do Captain) — a app só LEMBRA que existem e deixa
    // marcar "já usei", nunca decide por ti se compensa nem aplica o efeito
    // sozinha (ver onceAbilities nas datasheets, renderOnceAbilitiesCard).
    // Chave "idDaUnidade|datasheet|índice" -> { round: N em que foi marcada }.
    onceAbilityUsed: {},
    // SYMBIOTIC TARGETING (Exocrine) e GRISLY SPECTACLE (Haruspex)
    symbioticTarget: null, grislyDone: {},
    neuralAskedInstance: null, neuralTargetId: null,
    // Boss' Ammo Runt: decisão por ativação (unidade+fase) -> "yes"/"no".
    ammoRuntChoice: {},
    // Hail of Bolts (Intercessor Squad): alvo escolhido por ativação + alvos recusados.
    hailChoice: {},
    // Disruption Bombardment (Barbgaunts): alvo INFANTRY escolhido por ativação.
    disruptChosen: {},
    // Quem joga primeiro; War Cry (turno em que foi usado); resposta "a 6\" de
    // Synapse?" por fase+unidade; unidade marcada pelo Bust 'Em neste turno.
    firstPlayerKey: "playerA", warCry: {}, synapseNear: {}, busted: null,
  },
};

function emptyCycle() {
  return {
    attackerId: "", weaponIdx: "", targetId: "",
    step: 0, // 0=picking,1=hit,2=wound,3=save,4.5=manualDamage,5=result
    hits: null, wounds: null, failedSaves: null,
    allocOrder: null, manualDamage: null, deadByGroup: null,
    diceRolls: {}, voice: {},
    // Ajuste manual (+/-) que o jogador aplica ao threshold de acertar/ferir
    // por causa de modificadores da mesa física (cobertura, stratagems...).
    // A app nunca decide o modificador sozinha — só soma/subtrai o que o
    // jogador já sabe.
    hitAdjust: 0, bsAdjust: 0, woundAdjust: 0, saveAdjust: 0,
    // DEVASTATING WOUNDS: quantos dos wounds confirmados foram um 6 não
    // modificado (critical wound) — viram mortal wounds diretas, sem save.
    // critInstances: array com 1 instância de dano (= weapon.D) por critical
    // wound, processada pelo MESMO resolveGroupDamage dos saves falhados
    // normais (sem save, mas respeitando W do alvo e o dano já acumulado no
    // modelo atual). critInstancesByGroup: essas instâncias já repartidas
    // por grupo de alocação (cascata igual à dos saves falhados), calculada
    // assim que os críticos são confirmados — antes de se saber os saves
    // normais, que continuam a passar por save roll.
    critWounds: null, critInstances: null, critInstancesByGroup: null,
    // Fire Overwatch (snap shooting).
    snap: false,
    within12: null,
    // SUSTAINED HITS X: quantos dos hits confirmados foram um 6 não
    // modificado — cada um gera X hits automáticos adicionais.
    sustainedHits: null,
    // HEAVY: condição física (a unidade não se moveu mais de 3" este turno)
    // respondida no passo de hits — se Sim, +1 ao acertar (melhora o
    // threshold em 1, mesma lógica do ajuste manual de threshold).
    heavyStationary: null,
    // Lethal Hits condicional a ter carregado este turno (ex: Vanguard
    // Assault) — pergunta antes do passo de hits; se Sim, os 6 não
    // modificados no hit roll tornam-se wounds automáticos (sem wound
    // roll para esses).
    chargedThisTurn: null, lethalHitCrits: null,
    // FEEL NO PAIN: sucessos reportados depois do save normal, que cancelam
    // mortes já calculadas (ability de unidade, nunca decidida pela app).
    fnpSuccesses: null,
    // Resposta à condição física de uma Feel No Pain do tipo "ask" (ex:
    // Ancient "perto de objetivo ou a 6\" do centro") — null até o jogador
    // confirmar; nunca decidida sozinha pela app.
    fnpConditionAnswered: null,
    // Bug B: lista base de instâncias de dano (antes do FNP) para o passo de FNP.
    fnpBase: null, fnpEffectiveDamage: null,
    // DEATH SCREAM (Screamer-Killer): depois de disparar e acertar, o alvo
    // testa Battleshock com -1 — perguntado uma vez por ataque resolvido
    // (Shooting Phase só), nunca decidido sozinho pela app.
    deathScreamAsked: null,
    // DISRUPTION BOMBARDMENT (Barbgaunts): sem teste nenhum (não é uma
    // ability condicional a um roll) — só marca o alvo como "disrupted" se
    // houve ≥1 hit, uma vez por ataque resolvido (Shooting Phase só).
    disruptionApplied: null,
    // Quantos modelos da unidade atacante disparam/lutam com a arma
    // escolhida contra este alvo — por defeito o liveCount do(s) grupo(s)
    // donos da arma, mas o jogador pode reduzir (fora de alcance, sem linha
    // de vista, etc.). Multiplica o máximo de Attacks/hits — nunca assume
    // só 1 modelo.
    modelsAttacking: null,
    // DEADLY DEMISE X (Screamer-Killer, Psychophage): ao morrer, rola 1D6 —
    // num 6, unidades a 6" (de qualquer jogador) sofrem X mortal wounds cada.
    // A app não sabe posições físicas, por isso só regista o roll e o
    // resultado; a aplicação do dano a unidades próximas é sempre manual.
    deadlyDemiseAsked: null, deadlyDemiseRoll: null, deadlyDemiseTriggered: false,
    // HAZARDOUS: depois de disparar/lutar com uma arma HAZARDOUS, rola 1D6
    // por modelo que a usou — resultados guardados aqui para mostrar no
    // Resultado (nunca afeta o alvo, só a própria unidade atacante).
    hazardousAsked: null, hazardousFailCount: null, hazardousAllocOrder: null, hazardousResult: null,
    hazardousFnpDone: null, hazardousFnpAnswered: null, hazardousFnpSuccesses: null,
    // HOLD STILL AND SAY AARGH (Painboy, 'Urty syringe): crítico no wound
    // roll contra alvo não-VEHICLE causa D6 mortal wounds extra.
    critMwAsked: null, critMwCritCount: null, critMwRoll: null,
    symbioticApplied: false, grislySelected: null, grislyAsked: false, suppressApplied: false,
    saboteurHit: null, saboteurWound: null, feederApplied: false, nodeLashWound: null,
    // Bolter Discipline e semelhantes (campo askHitBonus da ficha): resposta do jogador.
    askHitAnswer: null,
    // EXHORTATION OF RAGE (Chaplain with Jump Pack): opcional, na Fight
    // Phase, antes dos ataques normais desta unidade — o jogador escolhe se
    // usa, contra que unidade inimiga (Engagement Range, físico, o jogador
    // sabe), e o resultado final de mortal wounds já resolvido (o app nunca
    // decide usar ou não). Vive no picker (step 0), não no ciclo de ataque
    // em si — reposto sempre que o atacante muda.
    exhortationAsked: null, exhortationUsing: false, exhortationTargetId: "", exhortationMortalWounds: null,
    // RAPID FIRE X / MELTA X: condição física (alcance) respondida no ecrã
    // de escolha da arma, antes do passo 1. CLEAVE X / BLAST X: contagem de
    // modelos do alvo, também respondida aí (partilhada entre as duas).
    rapidFireHalfRange: null, meltaHalfRange: null, blastCleaveModels: null,
    // Ajuste manual genérico ao Attacks, para abilities de UNIDADE que o
    // sistema de keywords (Rapid Fire/Cleave/Melta/Blast) não cobre porque
    // não estão na arma (ex: Dakkablitz, Hail of Bolts, Da Biggest and da
    // Best) — o jogador confirma o valor, a app nunca decide a condição.
    abilityAttacksAdjust: 0,
    // Attacks base rolados fisicamente quando a arma tem A variável (ex:
    // D3) E um bónus de Rapid Fire/Cleave/Blast a somar — só usado nesse
    // caso; com A fixo o bónus soma-se diretamente, sem perguntar nada.
    attacksRolled: null,
    // Usados só quando os grupos de alocação do alvo têm saves efetivos
    // diferentes (ex: líder com InvSv vs esquadrão sem) — nesse caso os
    // saves têm de ser resolvidos grupo a grupo, não com um número só.
    groupFlow: null, groupCursor: 0, woundsPool: 0, groupResults: {},
  };
}

function render() {
  const root = document.getElementById("root");
  root.innerHTML = "";
  root.appendChild(el("h1", { text: "⚔ W40K TRACKER — ARMAGEDDON" }));
  root.appendChild(el("div", { class: "subtitle", text: "Pré-visualização: Setup + sequência do turno (Command → Movement → Shooting → Charge → Fight)" }));
  root.appendChild(el("div", { class: "subtitle", id: "rules-version", text: "Regras: versão de " + RULES_VERSION_DATE + " (dados congelados — atualizados só quando decidido)" }));
  root.appendChild(el("div", { class: "subtitle", id: "points-version", text: "Pontos: " + POINTS_VERSION + " (" + POINTS_CONFIRMED.confirmed + " de " + POINTS_CONFIRMED.total + " confirmadas)" }));
  root.appendChild(el("div", { class: "devbanner", text:
    "⚠ Pré-visualização em JavaScript puro para validar o fluxo antes de construir a app completa em React+Vite (é preciso instalar Node.js para esse passo). " +
    "O estado grava-se sozinho neste dispositivo (localStorage) e a app funciona offline depois da primeira visita (service worker). Hits/wounds/saves têm ditado por voz (🎤, pt-PT) como alternativa ao clique. Cada fase mostra os Core Stratagems relevantes (referência — a app nunca os ativa sozinha)."
  }));
  if (swUpdateAvailable) {
    const banner = el("div", { class: "update-banner" });
    banner.appendChild(el("span", { text: "⬆️ Nova versão disponível." }));
    const btn = el("button", { text: "Recarregar" });
    btn.onclick = () => {
      if (swWaitingWorker) swWaitingWorker.postMessage("skipWaiting");
      else window.location.reload();
    };
    banner.appendChild(btn);
    document.body.appendChild(banner);
  }

  const tabs = el("div", { class: "tabs" });
  const tabSetup = el("div", { class: "tab" + (state.tab === "setup" ? " active" : ""), text: "1. Setup", onclick: () => { state.tab = "setup"; render(); } });
  const tabTurno = el("div", { class: "tab" + (state.tab === "turno" ? " active" : ""), text: "2. Turno", onclick: () => { state.tab = "turno"; render(); } });
  const tabEstado = el("div", { class: "tab" + (state.tab === "estado" ? " active" : ""), text: "3. Estado do Jogo", onclick: () => { state.tab = "estado"; render(); } });
  tabs.appendChild(tabSetup); tabs.appendChild(tabTurno); tabs.appendChild(tabEstado);
  root.appendChild(tabs);

  if (state.tab === "setup") root.appendChild(renderSetup());
  else if (state.tab === "estado") root.appendChild(renderEstadoJogo());
  else root.appendChild(renderTurno());

  root.appendChild(el("div", { class: "app-footer", text: "Versão: " + (typeof APP_VERSION !== "undefined" ? APP_VERSION : "?") }));

  saveStateToLocalStorage();
}

// ---------------------------------------------------------------------------
// Persistência local — sobrevive a fechar a página ou bloquear o telemóvel.
// Guarda-se sozinho a seguir a cada render(); carrega-se uma vez no arranque.
// ---------------------------------------------------------------------------
const LOCAL_STORAGE_KEY = window.W40K_STORAGE_KEY || "w40k_tracker_armageddon_state_v1";
function saveStateToLocalStorage() {
  try {
    localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify({
      setup: state.setup, game: state.game, tab: state.tab, uidCounter: uidCounter, attackLog: state.attackLog,
    }));
  } catch (e) { /* localStorage indisponível (ex: modo privado) — ignora silenciosamente */ }
}
function loadStateFromLocalStorage() {
  try {
    const raw = localStorage.getItem(LOCAL_STORAGE_KEY);
    if (!raw) return;
    const saved = JSON.parse(raw);
    if (saved.setup) Object.assign(state.setup, saved.setup);
    if (saved.game) Object.assign(state.game, saved.game);
    if (saved.tab) state.tab = saved.tab;
    if (saved.uidCounter) uidCounter = Math.max(uidCounter, saved.uidCounter);
    if (saved.attackLog) state.attackLog = saved.attackLog;
    refreshUnitStats();
  } catch (e) { /* estado gravado corrompido/antigo — arranca do zero em vez de partir */ }
}

// Os stats são copiados para cada unidade quando é adicionada: um jogo gravado
// antes de uma atualização das fichas ficava com os valores antigos.
function refreshUnitStats() {
  [state.setup.playerA, state.setup.playerB].forEach(p => p.units.forEach(u => u.groups.forEach(g => {
    const ds = findDatasheet(library, g.datasheetName);
    if (!ds) return;
    const profile = ds.profiles.find(x => x.key === g.key) || ds.profiles[0];
    const wasFull = g.woundsRemainingOnCurrent == null || g.woundsRemainingOnCurrent >= g.stats.W;
    g.stats = Object.assign({}, profile.stats);
    g.woundsRemainingOnCurrent = wasFull ? g.stats.W : Math.min(g.woundsRemainingOnCurrent, g.stats.W);
  })));
}

// "Novo jogo": limpa ronda/fase/CP/baixas/battle-shock, mas mantém os
// jogadores, as unidades escolhidas e o texto de missão (ver prompt original).
function startNewGame() {
  [state.setup.playerA, state.setup.playerB].forEach(player => {
    player.cp = 0;
    player.units.forEach(u => {
      u.battleshocked = false;
      u.disrupted = false;
      u.suppressedBy = null;
      u.engagedWithUnitId = null;
      u.noChargeKey = null;
      u.effects = [];
      u.groups.forEach(g => { g.liveCount = g.initialCount; g.woundsRemainingOnCurrent = g.stats.W; });
    });
  });
  state.game = { round: 1, activePlayerKey: "playerA", phase: "command", ended: false, checklist: {}, battleshockRolls: {}, battleshockSynapse: {}, advanceRoll: { unitId: "", die: null }, chargeRoll: { unitId: "", dice: [] }, score: { playerA: [], playerB: [] }, actedByPhaseInstance: {}, usedWeaponsByUnit: {}, onceAbilityUsed: {}, symbioticTarget: null, grislyDone: {}, neuralAskedInstance: null, neuralTargetId: null, ammoRuntChoice: {}, hailChoice: {}, disruptChosen: {}, firstPlayerKey: firstPlayerKey(), warCry: {}, synapseNear: {}, busted: null };
  state.cycle = emptyCycle();
  state.attackLog = [];
}

// ---------------------------------------------------------------------------
// SEQUÊNCIA DO TURNO — Battle Round = 2 turnos, 5 fases cada (core_rules_reference.md)
// ---------------------------------------------------------------------------
function activePlayer() { return state.setup[state.game.activePlayerKey]; }
function activePlayerName() {
  const p = activePlayer();
  return p.name || (state.game.activePlayerKey === "playerA" ? "Jogador A" : "Jogador B");
}
// Chave desta instância concreta de fase — usada para marcar unidades que
// já terminaram a ativação (Shooting/Fight). Recuar/Avançar dentro da MESMA
// instância mantém a marcação; uma nova ronda ou a próxima vez que este
// jogador chegar a esta fase é uma chave diferente, por isso começa limpa.
function phaseInstanceKey() {
  return state.game.round + "-" + state.game.activePlayerKey + "-" + state.game.phase;
}
function actedSetForCurrentPhase() {
  const key = phaseInstanceKey();
  if (!state.game.actedByPhaseInstance[key]) state.game.actedByPhaseInstance[key] = [];
  return state.game.actedByPhaseInstance[key];
}
function markUnitActedThisPhase(unitId) {
  const arr = actedSetForCurrentPhase();
  const idStr = String(unitId);
  if (!arr.includes(idStr)) arr.push(idStr);
}
// Cada arma dispara/luta uma vez por fase. Identifica-se por datasheet de
// origem + nome (não por índice, que pode variar consoante a lista de
// armas da unidade) e fica associada à ativação atual desta unidade nesta
// instância de fase — continuar com "outro ataque com esta unidade" não
// limpa isto, mas terminar a unidade ou uma nova instância de fase sim.
// profileOf (opcional): perfis alternativos da MESMA arma física (ex:
// Smite normal/focused, Plasma pistol standard/supercharge, Grenade
// launcher frag/krak) têm nomes diferentes mas são o mesmo modelo/arma —
// só se pode disparar UM dos perfis por ativação. Sem isto, "já usado"
// não bloqueava o outro perfil (Bug K).
function weaponIdentity(weapon) {
  return (weapon.sourceDatasheet || "") + "|" + (weapon.profileOf || weapon.name);
}
function usedWeaponsSetFor(unitId) {
  const key = phaseInstanceKey() + "-" + unitId;
  if (!state.game.usedWeaponsByUnit[key]) state.game.usedWeaponsByUnit[key] = [];
  return state.game.usedWeaponsByUnit[key];
}
function markWeaponUsed(unitId, weapon) {
  const arr = usedWeaponsSetFor(unitId);
  const wid = weaponIdentity(weapon);
  if (!arr.includes(wid)) arr.push(wid);
}
function isWeaponUsed(unitId, weapon) {
  return usedWeaponsSetFor(unitId).includes(weaponIdentity(weapon));
}
// Checklist "Armas já resolvidas: Captain ✓ / Ancient ☐ / Intercessors ☐"
// para Attached Units (líder(es) + esquadrão, vários datasheetNames) — só
// para deixar claro, antes de "terminar esta unidade", que ainda falta
// resolver a arma de outro modelo. Null para unidades de 1 datasheet só
// (não há nada para desambiguar). Datasheets sem nenhuma arma nesta fase
// (ex: só tem melee e estamos em Shooting) ficam marcadas "—", nem ✓ nem
// ☐, para não parecerem uma ativação em falta que na verdade não existe.
function unitWeaponChecklistText(attacker, phaseKey) {
  if (!attacker || attacker.datasheetNames.length < 2) return null;
  const weapons = weaponsForPhase(attacker, phaseKey);
  const parts = attacker.datasheetNames.map(name => {
    const own = weapons.filter(w => w.sourceDatasheet === name);
    if (own.length === 0) return name + " —";
    return name + (own.every(w => isWeaponUsed(attacker.id, w)) ? " ✓" : " ☐");
  });
  return "Armas já resolvidas nesta fase: " + parts.join(" / ");
}
function unitsOf(playerKey) {
  return state.setup[playerKey].units;
}
function totalLive(u) { return u.groups.reduce((s, g) => s + g.liveCount, 0); }
// Half-strength (08.03 e Starting Strength): numa unidade que começou com 1 só
// modelo contam as wounds; nas outras, o nº de modelos. "At or below" = metade ou menos.
function atOrBelowHalf(u) {
  if (totalInitial(u) > 1) return totalLive(u) * 2 <= totalInitial(u);
  const g = u.groups[0];
  const left = g.woundsRemainingOnCurrent != null ? g.woundsRemainingOnCurrent : g.stats.W;
  return left * 2 <= g.stats.W;
}
function needsBattleshockTest(u) { return totalLive(u) > 0 && (u.battleshocked || atOrBelowHalf(u)); }
function totalInitial(u) { return u.groups.reduce((s, g) => s + g.initialCount, 0); }
// u.label é um nome guardado (editável pelo jogador) — não convém tentar
// reescrever um "(N)" lá dentro por regex, porque o jogador pode ter
// renomeado para qualquer texto. Em vez disso, computa-se sempre de novo
// (nunca gravado no estado) quanto está vivo agora e junta-se ao label só
// para mostrar — assim escolher atacante/alvo mostra sempre o nº atual de
// modelos, não o tamanho original da squad.
function unitLiveLabel(u) {
  const initial = totalInitial(u);
  let label = initial <= 1 ? u.label : (u.label + " — " + totalLive(u) + "/" + initial + " vivos");
  if (u.battleshocked) label += " ☠️ BATTLESHOCKED";
  if (u.disrupted) label += " 🐌 DISRUPTED (-2 M/Advance/Charge)";
  if (u.suppressedBy) label += " 🔻 SUPPRESSED (-1 to hit)";
  if (u.noChargeKey && u.noChargeKey === state.game.round + "-" + state.game.activePlayerKey) label += " 🚫 NÃO PODE DECLARAR CHARGE (moveu depois de disparar)";
  return label;
}
// Badge visível de "esta unidade está battleshocked" — usado fora do
// cartão de Battle-shock da Command Phase (Setup, Estado do Jogo), para
// nunca se esquecer disto ao chegar à Charge Phase (não pode carregar) ou
// ao contar Objective Control (OC cai a 0) mais tarde na ronda.
function renderBattleshockBadge() {
  return el("span", { class: "battleshock-badge", text: "☠️ Battleshocked" });
}
// Badge visível de "esta unidade está disrupted" (Disruption Bombardment
// dos Barbgaunts e semelhantes) — lembra o -2 ao Move/Advance/Charge até
// ao fim do próximo turno do adversário. Limpa-se sozinho no fim desse
// turno (ver clearExpiredDisruption(), chamado a partir de advancePhase()).
function renderDisruptedBadge() {
  return el("span", { class: "disrupted-badge", text: "🐌 Disrupted (-2 M/Advance/Charge)" });
}
function playerFactionLabel(player) {
  const factions = new Set(player.units.map(u => u.faction));
  if (factions.size === 0) return "—";
  if (factions.size === 1) return [...factions][0];
  return "Mista";
}
function playerTotals(player) {
  return player.units.reduce((acc, u) => {
    acc.live += totalLive(u);
    acc.initial += totalInitial(u);
    return acc;
  }, { live: 0, initial: 0 });
}
// Regista um ataque já resolvido no ciclo de combate — para consulta na tab
// "Estado do Jogo" (mais recente primeiro) E para permitir desfazer parcial
// (pedido B: "Desfazer último ataque"), sem precisar de um reset total ao
// jogo. Guarda um snapshot do alvo ANTES de applyDeaths() correr (chamado
// sempre a seguir a logAttack nos dois pontos onde isto é invocado), para
// undoLastAttack() poder restaurar exatamente o liveCount/woundsRemaining
// de cada grupo. unitMarkedActed distingue "terminar unidade" (também
// desfaz o "já atuou esta fase") de "resolver outro ataque com a mesma
// unidade" (não mexe nisso). phaseInstanceKey fica fixo no momento do
// ataque — usedWeaponsByUnit/actedByPhaseInstance são sempre desfeitos
// nessa chave específica, nunca na "atual" (que pode já ter mudado se o
// jogador navegou de fase sem voltar a atacar).
function logAttack(attacker, weapon, target, totalDead, opts) {
  opts = opts || {};
  // Bust 'Em (Wartrakks): a 1ª unidade atingida pelos tiros fica "busted" até ao fim do turno.
  if (state.game.phase === "shooting" && state.cycle.hits > 0 && attacker.datasheetNames.some(n => (findDatasheet(library, n) || {}).bustEm)
    && !(state.game.busted && state.game.busted.turn === turnIndex())) {
    state.game.busted = { turn: turnIndex(), targetId: target.id };
  }
  state.attackLog.unshift({
    round: state.game.round,
    attackerId: attacker.id,
    attackerLabel: attacker.label,
    targetId: target.id,
    targetLabel: target.label,
    weaponName: weapon.name,
    weaponId: weaponIdentity(weapon),
    dead: totalDead,
    phaseInstanceKey: phaseInstanceKey(),
    unitMarkedActed: !!opts.unitMarkedActed,
    groupsBefore: target.groups.map(g => ({ key: g.key, liveCount: g.liveCount, woundsRemainingOnCurrent: g.woundsRemainingOnCurrent })),
  });
}
// Só o ataque mais recente (attackLog[0]) é desfazível — nunca em cascata.
// Assim que outro ataque qualquer é registado, ele passa a ocupar o
// índice 0 e este deixa de ter o botão (ver renderAttackHistory).
function undoLastAttack() {
  const entry = state.attackLog[0];
  if (!entry) return;
  const realTarget = findRealUnit(entry.targetId);
  if (realTarget) {
    entry.groupsBefore.forEach(gb => {
      const g = realTarget.groups.find(gr => gr.key === gb.key);
      if (g) { g.liveCount = gb.liveCount; g.woundsRemainingOnCurrent = gb.woundsRemainingOnCurrent; }
    });
  }
  const usedKey = entry.phaseInstanceKey + "-" + entry.attackerId;
  if (state.game.usedWeaponsByUnit[usedKey]) {
    state.game.usedWeaponsByUnit[usedKey] = state.game.usedWeaponsByUnit[usedKey].filter(wid => wid !== entry.weaponId);
  }
  if (entry.unitMarkedActed && state.game.actedByPhaseInstance[entry.phaseInstanceKey]) {
    const arr = state.game.actedByPhaseInstance[entry.phaseInstanceKey];
    const idx = arr.indexOf(String(entry.attackerId));
    if (idx !== -1) arr.splice(idx, 1);
  }
  state.attackLog.shift();
}

function resetPhaseTransientState() {
  state.game.checklist[state.game.phase] = {};
  state.game.advanceRoll = { unitId: "", die: null };
  state.game.chargeRoll = { unitId: "", dice: [] };
  state.cycle = emptyCycle();
}

// DISRUPTION BOMBARDMENT e semelhantes duram "até ao fim do próximo turno
// do adversário" — como os turnos alternam sempre A, B, A, B..., o turno
// seguinte ao de quem aplicou o efeito é sempre exatamente o turno do
// alvo, por isso basta limpar no fim do turno de quem está marcado.
function clearExpiredDisruption(playerKey) {
  state.setup[playerKey].units.forEach(u => { u.disrupted = false; });
}

// INDISCRIMINATE DETONATIONS (Wartrakk): a unidade suprimida testa -1 to hit
// até ao início do PRÓXIMO Command phase de quem a suprimiu — ou seja, limpa-se
// quando o turno passa a ser desse jogador (a unidade suprimida joga o seu
// próprio turno pelo meio, já com o -1).
function clearSuppressed(newActiveKey) {
  [state.setup.playerA, state.setup.playerB].forEach(pl => pl.units.forEach(u => {
    if (u.suppressedBy === newActiveKey) u.suppressedBy = null;
  }));
}

function advancePhase() {
  const idx = PHASES.findIndex(p => p.key === state.game.phase);
  if (idx < PHASES.length - 1) {
    state.game.phase = PHASES[idx + 1].key;
  } else if (state.game.activePlayerKey === firstPlayerKey()) {
    clearExpiredDisruption(firstPlayerKey());
    state.game.activePlayerKey = secondPlayerKey();
    clearSuppressed(secondPlayerKey());
    state.game.phase = "command";
  } else if (state.game.round < 5) {
    clearExpiredDisruption(secondPlayerKey());
    state.game.activePlayerKey = firstPlayerKey();
    clearSuppressed(firstPlayerKey());
    state.game.phase = "command";
    state.game.round += 1;
  } else {
    clearExpiredDisruption(secondPlayerKey());
    state.game.ended = true;
  }
  resetPhaseTransientState();
}

function retreatPhase() {
  if (state.game.ended) {
    state.game.ended = false;
    resetPhaseTransientState();
    return;
  }
  const idx = PHASES.findIndex(p => p.key === state.game.phase);
  if (idx > 0) {
    state.game.phase = PHASES[idx - 1].key;
  } else if (state.game.activePlayerKey === secondPlayerKey()) {
    state.game.activePlayerKey = firstPlayerKey();
    state.game.phase = "fight";
  } else if (state.game.round > 1) {
    state.game.activePlayerKey = secondPlayerKey();
    state.game.phase = "fight";
    state.game.round -= 1;
  } else {
    return; // já no início da batalha, nada antes disto
  }
  resetPhaseTransientState();
}

// ---------------------------------------------------------------------------
// TAB "ESTADO DO JOGO" — só lê/edita o mesmo state.setup que o ciclo de
// ataque já atualiza (liveCount por grupo). Não é um mapa, não rastreia
// posições, não introduz uma segunda fonte de verdade: é uma vista de
// vivo/morto para comparar com a mesa física, mais um histórico de ataques.
// ---------------------------------------------------------------------------
function renderEstadoJogo() {
  const wrap = el("div");
  const pA = state.setup.playerA;
  const pB = state.setup.playerB;
  const nameA = pA.name || "Jogador A";
  const nameB = pB.name || "Jogador B";
  const factionA = playerFactionLabel(pA);
  const factionB = playerFactionLabel(pB);
  const totA = playerTotals(pA);
  const totB = playerTotals(pB);

  const summary = el("div", { class: "card sticky-summary" });
  const line = el("div", { class: "summary-line" });
  const badgeA = el("span", { class: "faction-badge", text: (factionA === "—" ? nameA : factionA) + ": " + totA.live + "/" + totA.initial });
  styleFactionBadge(badgeA, factionA);
  line.appendChild(badgeA);
  line.appendChild(document.createTextNode("·"));
  const badgeB = el("span", { class: "faction-badge", text: (factionB === "—" ? nameB : factionB) + ": " + totB.live + "/" + totB.initial });
  styleFactionBadge(badgeB, factionB);
  line.appendChild(badgeB);
  summary.appendChild(line);
  wrap.appendChild(summary);

  wrap.appendChild(renderEstadoPlayerSection(pA, nameA, factionA));
  wrap.appendChild(el("div", { class: "estado-divider" }));
  wrap.appendChild(renderEstadoPlayerSection(pB, nameB, factionB));

  wrap.appendChild(renderAttackHistory());
  return wrap;
}

function renderEstadoPlayerSection(player, name, faction) {
  const card = el("div", { class: "card player-card" });
  styleFactionTopBorder(card, faction);
  const head = el("div", { class: "row" });
  head.appendChild(el("h2", { text: name }));
  const tot = playerTotals(player);
  const badge = el("span", { class: "faction-badge", text: tot.live + "/" + tot.initial + " vivos" });
  styleFactionBadge(badge, faction);
  head.appendChild(badge);
  card.appendChild(head);

  if (player.units.length === 0) {
    card.appendChild(el("div", { class: "empty", text: "Nenhuma unidade configurada no Setup." }));
    return card;
  }

  player.units.forEach(u => {
    const isDead = totalLive(u) === 0;
    const ui = el("div", { class: "unit-instance" + (isDead ? " dead" : "") });
    styleFactionLeftBorder(ui, u.faction);
    const nameRow = el("div", { class: "estado-name-row" });
    nameRow.appendChild(el("div", { class: "estado-unit-name", text: u.label }));
    if (u.battleshocked) nameRow.appendChild(renderBattleshockBadge());
    if (u.disrupted) nameRow.appendChild(renderDisruptedBadge());
    ui.appendChild(nameRow);
    u.groups.forEach(g => {
      const row = el("div", { class: "row" });
      row.style.marginBottom = "4px";
      const groupDead = g.liveCount === 0;
      row.appendChild(el("span", { class: "estado-group-label" + (groupDead ? " dead" : ""), text: u.groups.length > 1 ? g.label : "Modelos vivos" }));
      const right = el("div", { style: "display:flex;align-items:center;gap:6px;" });
      const numIn = el("input", { type: "number" });
      numIn.style.width = "60px";
      numIn.value = g.liveCount;
      numIn.min = "0"; numIn.max = String(g.initialCount);
      numIn.oninput = e => { g.liveCount = Math.max(0, Math.min(g.initialCount, parseInt(e.target.value) || 0)); };
      numIn.onchange = () => render();
      right.appendChild(numIn);
      right.appendChild(el("span", { text: "/ " + g.initialCount + " vivos", style: "font-size:12px;color:var(--text-sec);white-space:nowrap;" }));
      row.appendChild(right);
      ui.appendChild(row);

      // Wounds do modelo "da frente" — só faz sentido mostrar/editar para
      // grupos com W>1 (vehicles/monsters, characters multi-wound) que
      // ainda tenham modelos vivos; um modelo W1 está sempre cheio ou
      // morto, não há estado parcial para acompanhar.
      if (g.liveCount > 0 && g.stats.W > 1) {
        const wRow = el("div", { class: "row" });
        wRow.style.marginBottom = "4px";
        wRow.appendChild(el("span", { class: "estado-group-label", text: "Wounds no modelo atual" }));
        const wRight = el("div", { style: "display:flex;align-items:center;gap:6px;" });
        const wInp = el("input", { type: "number" });
        wInp.style.width = "60px";
        const currentW = g.woundsRemainingOnCurrent != null ? g.woundsRemainingOnCurrent : g.stats.W;
        wInp.value = currentW;
        wInp.min = "1"; wInp.max = String(g.stats.W);
        wInp.oninput = e => { g.woundsRemainingOnCurrent = Math.max(1, Math.min(g.stats.W, parseInt(e.target.value) || 1)); };
        wInp.onchange = () => render();
        wRight.appendChild(wInp);
        wRight.appendChild(el("span", { text: "/ " + g.stats.W + " wounds", style: "font-size:12px;color:var(--text-sec);white-space:nowrap;" }));
        wRow.appendChild(wRight);
        ui.appendChild(wRow);
      }
    });
    card.appendChild(ui);
  });
  return card;
}

function renderAttackHistory() {
  const card = el("div", { class: "card" });
  const isOpen = !!state.ui.estadoHistoryOpen;
  const toggle = el("h2", { text: "Ver histórico de ataques " + (isOpen ? "▲" : "▾"), style: "cursor:pointer;" });
  toggle.onclick = () => { state.ui.estadoHistoryOpen = !isOpen; render(); };
  card.appendChild(toggle);
  if (!isOpen) return card;
  if (state.attackLog.length === 0) {
    card.appendChild(el("div", { class: "empty", text: "Ainda não foi resolvido nenhum ataque nesta partida." }));
    return card;
  }
  state.attackLog.forEach((entry, i) => {
    const row = el("div", { class: "unit-instance", style: "font-size:12px;" });
    row.appendChild(el("div", {
      text: "Ronda " + entry.round + ": " + entry.attackerLabel + " atacou " + entry.targetLabel + " com " + entry.weaponName + " — " + entry.dead + " modelo(s) morto(s)",
    }));
    // Pedido B (desfazer parcial): só o ataque MAIS recente (i===0) pode
    // ser desfeito — assim que outro ataque acontece, este deixa de ser o
    // índice 0 e o botão desaparece, para nunca desfazer fora de ordem.
    if (i === 0) {
      const undoBtn = el("button", { class: "small", text: "↩ Desfazer último ataque" });
      undoBtn.style.marginTop = "6px";
      undoBtn.onclick = () => {
        undoLastAttack();
        render();
      };
      row.appendChild(undoBtn);
    }
    card.appendChild(row);
  });
  return card;
}

// ---------------------------------------------------------------------------
// LOG DE PONTUAÇÃO — entradas livres por jogador (descrição + VP), editáveis
// e apagáveis (erros de leitura/digitação em jogo ao vivo são comuns e sem
// isso um erro fica permanente no placar). A app só soma, nunca julga se uma
// missão/secundária foi cumprida. Visível em qualquer fase da tab Turno.
// ---------------------------------------------------------------------------
function scoreTotalFor(playerKey) {
  return (state.game.score[playerKey] || []).reduce((s, e) => s + e.vp, 0);
}
function playerDisplayName(playerKey) {
  return state.setup[playerKey].name || (playerKey === "playerA" ? "Jogador A" : "Jogador B");
}
function renderScoreBoard() {
  const card = el("div", { class: "card" });
  card.appendChild(el("h2", { text: "🏆 Pontuação" }));
  const totalsRow = el("div", { class: "row" });
  ["playerA", "playerB"].forEach(pk => {
    const box = el("div");
    box.appendChild(el("label", { text: playerDisplayName(pk) }));
    box.appendChild(el("div", { text: scoreTotalFor(pk) + " VP", style: "font-family:var(--display-font);font-size:20px;color:var(--gold);" }));
    totalsRow.appendChild(box);
  });
  card.appendChild(totalsRow);

  const isOpen = !!state.ui.scoreLogOpen;
  const toggle = el("div", { class: "toggle-mode", text: isOpen ? "fechar registo de pontuação" : "adicionar / ver registo de pontuação" });
  toggle.onclick = () => { state.ui.scoreLogOpen = !isOpen; render(); };
  card.appendChild(toggle);
  if (isOpen) {
    ["playerA", "playerB"].forEach(pk => card.appendChild(renderScorePlayerLog(pk)));
  }
  return card;
}
function renderScorePlayerLog(playerKey) {
  const wrap = el("div", { style: "margin-top:10px;padding-top:10px;border-top:1px dashed var(--border);" });
  wrap.appendChild(el("div", { text: playerDisplayName(playerKey), style: "font-family:var(--display-font);font-size:14px;letter-spacing:0.03em;margin-bottom:6px;" }));

  const entries = state.game.score[playerKey];
  if (entries.length === 0) {
    wrap.appendChild(el("div", { class: "step-hint", text: "Ainda sem entradas." }));
  }
  entries.slice().reverse().forEach(entry => {
    const row = el("div", { class: "unit-instance" });
    const top = el("div", { class: "row" });
    const descInput = el("input", { type: "text" });
    descInput.value = entry.description;
    descInput.style.fontSize = "13px";
    descInput.oninput = e => { entry.description = e.target.value; };
    descInput.onchange = () => render();
    top.appendChild(descInput);
    const vpInput = el("input", { type: "number" });
    vpInput.value = entry.vp;
    vpInput.style.width = "70px";
    vpInput.oninput = e => { entry.vp = parseInt(e.target.value) || 0; };
    vpInput.onchange = () => render();
    top.appendChild(vpInput);
    const delBtn = el("button", { class: "small", text: "✕" });
    delBtn.onclick = () => { state.game.score[playerKey] = state.game.score[playerKey].filter(x => x.id !== entry.id); render(); };
    top.appendChild(delBtn);
    row.appendChild(top);
    row.appendChild(el("div", { text: "Ronda " + entry.round, style: "font-size:10px;color:var(--text-sec);margin-top:2px;" }));
    wrap.appendChild(row);
  });

  const addRow = el("div", { class: "row" });
  addRow.style.marginTop = "6px";
  const newDesc = el("input", { type: "text", placeholder: "Descrição (ex: Missão X completa)" });
  let descVal = "";
  newDesc.oninput = e => { descVal = e.target.value; };
  addRow.appendChild(newDesc);
  const newVp = el("input", { type: "number", placeholder: "VP" });
  newVp.style.width = "70px";
  let vpVal = 0;
  newVp.oninput = e => { vpVal = parseInt(e.target.value) || 0; };
  addRow.appendChild(newVp);
  wrap.appendChild(addRow);
  const addBtn = el("button", { class: "primary", text: "+ Adicionar entrada" });
  addBtn.style.cssText = "width:100%;margin-top:6px;";
  addBtn.onclick = () => {
    if (!descVal.trim()) return;
    state.game.score[playerKey].push({ id: nextId(), round: state.game.round, description: descVal.trim(), vp: vpVal });
    render();
  };
  wrap.appendChild(addBtn);
  return wrap;
}

function renderTurno() {
  const wrap = el("div");

  const cpBar = el("div", { class: "card row" });
  const cpA = el("div");
  cpA.appendChild(el("label", { text: "CP " + (state.setup.playerA.name || "Jogador A") }));
  const cpARow = el("div", { class: "row" });
  cpARow.appendChild(el("button", { class: "small", text: "-", onclick: () => { state.setup.playerA.cp = Math.max(0, state.setup.playerA.cp - 1); render(); } }));
  cpARow.appendChild(el("span", { class: "big-num", text: String(state.setup.playerA.cp), style: "font-size:18px;font-weight:600;margin:0 8px;" }));
  cpARow.appendChild(el("button", { class: "small", text: "+", onclick: () => { state.setup.playerA.cp += 1; render(); } }));
  cpA.appendChild(cpARow);
  const cpB = el("div");
  cpB.appendChild(el("label", { text: "CP " + (state.setup.playerB.name || "Jogador B") }));
  const cpBRow = el("div", { class: "row" });
  cpBRow.appendChild(el("button", { class: "small", text: "-", onclick: () => { state.setup.playerB.cp = Math.max(0, state.setup.playerB.cp - 1); render(); } }));
  cpBRow.appendChild(el("span", { class: "big-num", text: String(state.setup.playerB.cp), style: "font-size:18px;font-weight:600;margin:0 8px;" }));
  cpBRow.appendChild(el("button", { class: "small", text: "+", onclick: () => { state.setup.playerB.cp += 1; render(); } }));
  cpB.appendChild(cpBRow);
  cpBar.appendChild(cpA); cpBar.appendChild(cpB);
  wrap.appendChild(cpBar);
  wrap.appendChild(renderScoreBoard());

  if (state.game.ended) {
    const card = el("div", { class: "card" });
    card.appendChild(el("h2", { text: "Fim da batalha" }));
    card.appendChild(el("div", { class: "step-hint", text: "As 5 rondas terminaram. Consulta o teu log de pontuação físico para apurar o vencedor." }));
    const restartBtn = el("button", { class: "primary", text: "Recomeçar batalha (mantém unidades)" });
    restartBtn.style.width = "100%";
    restartBtn.onclick = () => { startNewGame(); render(); };
    card.appendChild(restartBtn);
    const backBtn = el("button", { text: "← Recuar para a Fight Phase da última ronda" });
    backBtn.style.cssText = "width:100%;margin-top:8px;";
    backBtn.onclick = () => { retreatPhase(); render(); };
    card.appendChild(backBtn);
    wrap.appendChild(card);
    return wrap;
  }

  const header = el("div", { class: "card" });
  header.style.background = "var(--surface2)";

  const dial = el("div", { class: "round-dial" });
  dial.appendChild(el("span", { class: "num", text: state.game.round + "/5" }));
  const pips = el("div", { class: "round-pips" });
  for (let i = 1; i <= 5; i++) {
    pips.appendChild(el("span", { class: "pip" + (i < state.game.round ? " done" : "") }));
  }
  dial.appendChild(pips);
  header.appendChild(dial);
  header.appendChild(el("div", {
    text: "Turno de " + activePlayerName(),
    style: "font-family:var(--display-font);text-align:center;letter-spacing:0.05em;font-size:15px;color:var(--text);margin-bottom:10px;text-transform:uppercase;",
  }));

  const phaseTrackEl = el("div", { class: "phase-track" });
  const currentPhaseIdx = PHASES.findIndex(p => p.key === state.game.phase);
  PHASES.forEach((p, i) => {
    const cls = "phase-token" + (i === currentPhaseIdx ? " current" : i < currentPhaseIdx ? " done" : "");
    const tok = el("div", { class: cls });
    tok.appendChild(el("div", { class: "n", text: String(i + 1) }));
    tok.appendChild(el("div", { text: p.label }));
    tok.onclick = () => { state.game.phase = p.key; state.cycle = emptyCycle(); render(); };
    phaseTrackEl.appendChild(tok);
  });
  header.appendChild(phaseTrackEl);

  const navRow = el("div", { class: "row" });
  navRow.style.marginTop = "8px";
  const atVeryStart = !state.game.ended && state.game.round === 1 && state.game.activePlayerKey === "playerA" && state.game.phase === "command";
  const backBtn = el("button", { text: "← Recuar" });
  backBtn.style.flex = "1";
  backBtn.disabled = atVeryStart;
  backBtn.onclick = () => { retreatPhase(); render(); };
  navRow.appendChild(backBtn);
  const nextBtn = el("button", { class: "primary", text: "Avançar →" });
  nextBtn.style.flex = "1";
  nextBtn.onclick = () => { advancePhase(); render(); };
  navRow.appendChild(nextBtn);
  header.appendChild(navRow);
  wrap.appendChild(header);

  if (state.game.phase === "command") wrap.appendChild(renderCommandPhase());
  else if (state.game.phase === "movement") wrap.appendChild(renderMovementPhase());
  else if (state.game.phase === "shooting") wrap.appendChild(renderAttackCycle("shooting"));
  else if (state.game.phase === "charge") wrap.appendChild(renderChargePhase());
  else if (state.game.phase === "fight") wrap.appendChild(renderAttackCycle("fight"));

  return wrap;
}

function renderChecklist(phaseKey, items) {
  const card = el("div", { class: "card" });
  if (!state.game.checklist[phaseKey]) state.game.checklist[phaseKey] = {};
  const done = state.game.checklist[phaseKey];
  items.forEach((item, i) => {
    const row = el("label", { style: "display:flex;align-items:center;gap:8px;font-size:13px;padding:5px 0;cursor:pointer;" });
    const cb = el("input", { type: "checkbox" });
    cb.checked = !!done[i];
    cb.onchange = e => { done[i] = e.target.checked; render(); };
    row.appendChild(cb);
    row.appendChild(el("span", { text: item }));
    card.appendChild(row);
  });
  return card;
}

// Testa Battle-shock para UMA unidade — usado tanto na lista automática da
// Command Phase como em triggers imediatos de habilidades fora dela (ex:
// Death Scream do Screamer-Killer, na própria Shooting Phase do atacante).
// opts.rollPenalty (opcional, ex: -1): subtraído ao resultado antes de
// comparar com a LD — a app nunca decide a habilidade sozinha, só aplica o
// modificador já confirmado pelo pedido do jogador. opts.onConfirm(passed):
// chamado depois de u.battleshocked já estar atualizado.
function renderBattleshockRoll(u, opts) {
  const rollKey = String(u.id) + (opts.rollKeySuffix || "");
  const repGroup = u.groups.reduce((best, g) => (g.liveCount > (best ? best.liveCount : -1) ? g : best), null);
  const ld = parseThreshold(repGroup ? repGroup.stats.LD : null) || 7;
  const row = el("div", { class: "unit-instance" });
  styleFactionLeftBorder(row, u.faction);
  row.appendChild(el("div", { text: u.label + " — " + totalLive(u) + "/" + totalInitial(u) + " modelos" + (u.battleshocked ? " (já battle-shocked)" : ""), style: "font-size:13px;margin-bottom:6px;" }));

  // Synapse (Tyranids): unidade a 6" ou menos de uma fonte de Synapse testa
  // com 3D6 em vez de 2D6 — a app não sabe posições físicas, por isso
  // pergunta e nunca decide sozinha.
  const isTyranid = u.faction === "Tyranids";
  const synapseInRange = isTyranid && state.game.battleshockSynapse[rollKey] === true;
  if (isTyranid) {
    const synRow = el("div", { class: "row" });
    synRow.style.marginBottom = "6px";
    synRow.appendChild(el("label", { text: "A 6\" ou menos de Synapse?", style: "margin:0;font-size:11px;" }));
    const sel = el("select");
    sel.style.width = "auto";
    [["no", "Não"], ["yes", "Sim"]].forEach(([v, t]) => {
      const o = el("option", { value: v, text: t });
      if ((state.game.battleshockSynapse[rollKey] === true) === (v === "yes")) o.selected = true;
      sel.appendChild(o);
    });
    sel.onchange = e => { state.game.battleshockSynapse[rollKey] = e.target.value === "yes"; render(); };
    synRow.appendChild(sel);
    row.appendChild(synRow);
  }

  const diceCount = synapseInRange ? 3 : 2;
  const maxRoll = synapseInRange ? 18 : 12;
  const penalty = opts.rollPenalty || 0;
  const penaltyText = penalty ? (" (" + penalty + " ao resultado)") : "";
  row.appendChild(el("div", { class: "step-hint", text: "LD usada: " + (repGroup ? repGroup.stats.LD : "?") + " (grupo " + (repGroup ? repGroup.label : "?") + "). Rola " + diceCount + "D6" + penaltyText + " — precisas de " + ld + "+" + (penalty ? " (já com o modificador)" : "") + " para passar." }));
  const val = state.game.battleshockRolls[rollKey] || 0;
  const inp = el("input", { type: "number" });
  inp.value = val; inp.min = String(diceCount); inp.max = String(maxRoll);
  inp.oninput = e => { state.game.battleshockRolls[rollKey] = Math.max(0, parseInt(e.target.value) || 0); };
  row.appendChild(inp);
  const btn = el("button", { class: "primary", text: "Confirmar resultado" });
  btn.style.cssText = "width:100%;margin-top:6px;";
  btn.onclick = () => {
    const roll = (state.game.battleshockRolls[rollKey] || 0) + penalty;
    const passed = roll >= ld;
    u.battleshocked = !passed;
    delete state.game.battleshockRolls[rollKey];
    delete state.game.battleshockSynapse[rollKey];
    if (opts.onConfirm) opts.onConfirm(passed);
    render();
  };
  row.appendChild(btn);
  return row;
}

function renderCommandPhase() {
  const wrap = el("div");
  const p = activePlayer();

  wrap.appendChild(renderStratagemsCard("command"));
  const onceCardCommand = renderOnceAbilitiesCard("stratagem", "Abilities \"once per battle round\" ligadas a stratagems");
  if (onceCardCommand) wrap.appendChild(onceCardCommand);
  const neuralCard = renderNeuralDisruptionCard();
  if (neuralCard) wrap.appendChild(neuralCard);
  wrap.appendChild(renderChecklist("command", [
    "Ganhar 1 CP (ambos os jogadores)",
    "Testar battle-shock (unidades battle-shocked ou a metade força ou menos)",
    "Ativar habilidades de exército / comando",
    "Marcar pontos primários (a partir da ronda 2)",
  ]));

  const bsCard = el("div", { class: "card" });
  bsCard.appendChild(el("h2", { text: "Battle-shock — " + activePlayerName() }));
  const needsTest = p.units.filter(needsBattleshockTest);
  if (needsTest.length === 0) {
    bsCard.appendChild(el("div", { class: "empty", text: "Nenhuma unidade precisa de testar (todas acima de metade força e não battle-shocked)." }));
  }
  needsTest.forEach(u => bsCard.appendChild(renderBattleshockRoll(u, {})));
  wrap.appendChild(bsCard);

  return wrap;
}

function renderMovementPhase() {
  const wrap = el("div");
  wrap.appendChild(renderStratagemsCard("movement"));
  const onceCardMovement = renderOnceAbilitiesCard("stratagem", "Abilities \"once per battle round\" ligadas a stratagems");
  if (onceCardMovement) wrap.appendChild(onceCardMovement);
  wrap.appendChild(renderChecklist("movement", [
    "Escolher por unidade: parada / normal / advance (+1D6) / fall back",
    "Advance: não pode disparar (exceto ASSAULT) nem carregar depois",
    "Fall-back: só se engaged; não pode disparar, carregar ou fazer ações",
    "Verificar coerência (2\" entre modelos)",
    "Trazer reservas se aplicável",
  ]));

  const card = el("div", { class: "card" });
  card.appendChild(el("h2", { text: "Rolo de Advance" }));
  const p = activePlayer();
  const sel = el("select");
  sel.appendChild(el("option", { value: "", text: "— escolher unidade —" }));
  p.units.forEach(u => {
    const o = el("option", { value: u.id, text: u.label });
    if (String(u.id) === String(state.game.advanceRoll.unitId)) o.selected = true;
    sel.appendChild(o);
  });
  sel.onchange = e => { state.game.advanceRoll = { unitId: e.target.value, die: null }; render(); };
  card.appendChild(sel);

  const unit = p.units.find(u => String(u.id) === String(state.game.advanceRoll.unitId));
  if (unit) {
    // Move da unidade: o MENOR Move entre os grupos vivos (a unidade avança
    // à velocidade do modelo mais lento), não o do primeiro grupo da lista
    // — mesma classe de bug do Toughness acima.
    const unitLiveGroups = unit.groups.filter(g => g.liveCount > 0);
    const m = Math.min(...(unitLiveGroups.length ? unitLiveGroups : unit.groups).map(g => parseThreshold(g.stats.M) || 0));
    const grid = el("div", { class: "diegrid" }); grid.style.marginTop = "8px";
    for (let n = 1; n <= 6; n++) {
      const b = el("button", { text: String(n) });
      b.onclick = () => { state.game.advanceRoll.die = n; render(); };
      grid.appendChild(b);
    }
    card.appendChild(grid);
    if (state.game.advanceRoll.die !== null) {
      card.appendChild(el("div", { class: "result final", text: "Move total: " + m + "\" + " + state.game.advanceRoll.die + " = " + (m + state.game.advanceRoll.die) + "\"" }));
    }
  }
  wrap.appendChild(card);
  return wrap;
}

function renderChargePhase() {
  const wrap = el("div");
  wrap.appendChild(renderStratagemsCard("charge"));
  const onceCardCharge = renderOnceAbilitiesCard("stratagem", "Abilities \"once per battle round\" ligadas a stratagems");
  if (onceCardCharge) wrap.appendChild(onceCardCharge);
  wrap.appendChild(renderChecklist("charge", [
    "Elegível: unengaged, não moveu/avançou/recuou este turno, ≤12\" de um inimigo",
    "Rolar 2D6 = distância máxima do charge move",
    "Um resultado de 2 (dois 1) nunca é suficiente para completar o charge",
    "Terminar dentro de 1\" do alvo se possível, ou pelo menos engaged",
    "Sucesso → unidade ganha Fights First até ao fim do turno",
  ]));

  const card = el("div", { class: "card" });
  card.appendChild(el("h2", { text: "Rolo de Carga (2D6)" }));
  const p = activePlayer();
  const sel = el("select");
  sel.appendChild(el("option", { value: "", text: "— escolher unidade —" }));
  p.units.forEach(u => {
    const o = el("option", { value: u.id, text: unitLiveLabel(u) });
    if (String(u.id) === String(state.game.chargeRoll.unitId)) o.selected = true;
    sel.appendChild(o);
  });
  sel.onchange = e => { state.game.chargeRoll = { unitId: e.target.value, dice: [] }; render(); };
  card.appendChild(sel);

  if (state.game.chargeRoll.unitId) {
    const dice = state.game.chargeRoll.dice;
    const grid = el("div", { class: "diegrid" }); grid.style.marginTop = "8px";
    for (let n = 1; n <= 6; n++) {
      const b = el("button", { text: String(n) });
      b.disabled = dice.length >= 2;
      b.onclick = () => { if (dice.length < 2) { dice.push(n); render(); } };
      grid.appendChild(b);
    }
    card.appendChild(grid);
    const tally = el("div", { class: "tally" });
    tally.appendChild(document.createTextNode(dice.join(" + ") || "0 dados"));
    if (dice.length > 0) {
      const undo = el("button", { class: "small", text: "desfazer" }); undo.style.marginLeft = "8px";
      undo.onclick = () => { dice.pop(); render(); };
      tally.appendChild(undo);
    }
    card.appendChild(tally);
    if (dice.length === 2) {
      const total = dice[0] + dice[1];
      const isSnakeEyes = dice[0] === 1 && dice[1] === 1;
      card.appendChild(el("div", {
        class: "result final",
        text: "Distância de carga: " + total + "\"" + (isSnakeEyes ? " — dois 1s: nunca é suficiente para completar o charge" : ""),
      }));
    }
  }
  wrap.appendChild(card);
  return wrap;
}

// ---------------------------------------------------------------------------
// SETUP SCREEN
// ---------------------------------------------------------------------------
function renderSetup() {
  const wrap = el("div");
  wrap.appendChild(el("button", { class: "primary", text: "Abrir a app nova, para jogar à mesa", onclick: () => { window.location.href = "mesa.html"; } }));

  const grid = el("div", { class: "grid2" });
  grid.appendChild(renderPlayerColumn("A", state.setup.playerA));
  grid.appendChild(renderPlayerColumn("B", state.setup.playerB));
  wrap.appendChild(grid);

  // Biblioteca de datasheets — só referência (stats/armas), não adiciona nada
  const libCard = el("div", { class: "card" });
  libCard.appendChild(el("h2", { text: "Biblioteca de datasheets (referência)" }));
  const countsText = FACTIONS.map(f => (library[f.key] || []).length + " " + f.label).join(" + ");
  libCard.appendChild(el("div", { class: "step-hint", text: countsText + " — consulta stats e armas aqui. Para meter uma unidade em jogo usa o botão \"+ Escolher unidade\" de cada jogador acima." }));
  FACTIONS.forEach(f => libCard.appendChild(renderFactionDetails(f.label, library[f.key] || [])));
  wrap.appendChild(libCard);

  const missionCard = el("div", { class: "card" });
  missionCard.appendChild(el("h2", { text: "Missão (só referência visual)" }));
  const f1 = el("div", { class: "field" });
  f1.appendChild(el("label", { text: "Missão Primária" }));
  const ta1 = el("textarea", { placeholder: "Ex: Take and Hold" });
  ta1.value = state.setup.missionText;
  ta1.oninput = e => { state.setup.missionText = e.target.value; };
  f1.appendChild(ta1);
  missionCard.appendChild(f1);
  const f2 = el("div", { class: "field" });
  f2.appendChild(el("label", { text: "Deployment / Twist" }));
  const ta2 = el("textarea", { placeholder: "Ex: Hammer and Anvil, Sabotage" });
  ta2.value = state.setup.deploymentText;
  ta2.oninput = e => { state.setup.deploymentText = e.target.value; };
  f2.appendChild(ta2);
  missionCard.appendChild(f2);
  wrap.appendChild(missionCard);

  const ioCard = el("div", { class: "card" });
  ioCard.appendChild(el("h2", { text: "Exportar / Importar" }));
  const fb = el("div", { class: "filebtns" });
  fb.appendChild(el("button", { text: "⬇ Exportar JSON", onclick: exportJSON }));
  const fileInput = el("input", { type: "file", accept: "application/json" });
  fileInput.style.display = "none";
  fileInput.onchange = importJSON;
  const importBtn = el("button", { text: "⬆ Importar JSON", onclick: () => fileInput.click() });
  fb.appendChild(importBtn);
  fb.appendChild(fileInput);
  ioCard.appendChild(fb);
  if (state.ui.importError) {
    ioCard.appendChild(el("div", { class: "step-hint", text: state.ui.importError, style: "color:var(--danger);margin-top:6px;" }));
  }
  wrap.appendChild(ioCard);

  const newGameCard = el("div", { class: "card" });
  newGameCard.appendChild(el("h2", { text: "Novo jogo" }));
  newGameCard.appendChild(el("div", { class: "step-hint", text: "Repõe ronda, fase, CP, modelos vivos e battle-shock a zero — mantém jogadores, unidades escolhidas e texto de missão." }));
  // Nunca usar window.confirm() aqui — em PWA instalada (standalone, ex:
  // iOS "adicionar ao ecrã principal") os diálogos nativos do browser
  // (confirm/alert/prompt) podem falhar silenciosamente, fazendo o botão
  // parecer que "não funciona". Confirmação própria, dentro da app.
  if (!state.ui.confirmNewGame) {
    const newGameBtn = el("button", { class: "primary", text: "Começar novo jogo" });
    newGameBtn.style.width = "100%";
    newGameBtn.onclick = () => { state.ui.confirmNewGame = true; render(); };
    newGameCard.appendChild(newGameBtn);
  } else {
    newGameCard.appendChild(el("div", { class: "step-hint", text: "Tens a certeza? Isto repõe ronda, CP e modelos vivos — as unidades escolhidas mantêm-se.", style: "color:var(--gold);" }));
    const yesBtn = el("button", { class: "primary", text: "Sim, começar novo jogo" });
    yesBtn.style.width = "100%";
    yesBtn.onclick = () => {
      startNewGame();
      state.tab = "turno";
      state.ui.confirmNewGame = false;
      render();
    };
    newGameCard.appendChild(yesBtn);
    const cancelBtn = el("button", { text: "Cancelar" });
    cancelBtn.style.cssText = "width:100%;margin-top:8px;";
    cancelBtn.onclick = () => { state.ui.confirmNewGame = false; render(); };
    newGameCard.appendChild(cancelBtn);
  }
  wrap.appendChild(newGameCard);

  return wrap;
}

function exportJSON() {
  const blob = new Blob([JSON.stringify(state.setup, null, 2)], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url; a.download = "w40k_setup.json"; a.click();
  URL.revokeObjectURL(url);
}
function importJSON(e) {
  const file = e.target.files[0];
  if (!file) return;
  const reader = new FileReader();
  reader.onload = () => {
    try {
      state.setup = JSON.parse(reader.result);
      state.ui.importError = null;
      render();
    } catch (err) {
      // Nunca usar window.alert() aqui — mesma razão do confirm() do "Novo
      // jogo": pode falhar silenciosamente em PWA instalada.
      state.ui.importError = "JSON inválido: " + err.message;
      render();
    }
  };
  reader.readAsText(file);
}

function renderFactionDetails(label, list) {
  const d = el("details");
  d.appendChild(el("summary", { text: label + " (" + list.length + ")" }));
  list.forEach(ds => d.appendChild(renderDatasheetCard(ds)));
  return d;
}

function renderDatasheetCard(ds) {
  const dd = el("details");
  const summaryText = ds.name + " " + (ds.profiles.length > 1
    ? "(" + ds.profiles.map(p => p.label + " x" + p.count).join(" + ") + ")"
    : "(x" + ds.profiles[0].count + ")");
  dd.appendChild(el("summary", { text: summaryText }));
  const inner = el("div", { class: "card" });
  inner.style.margin = "0 0 8px";

  ds.profiles.forEach(p => {
    if (ds.profiles.length > 1) {
      const lbl = el("div", { text: p.label });
      lbl.style.cssText = "font-size:11px;color:var(--accent-text);margin-bottom:4px;";
      inner.appendChild(lbl);
    }
    const sg = el("div", { class: "statgrid" });
    const boxes = [["M", p.stats.M || "-"], ["T", p.stats.T], ["SV", p.stats.SV], ["InvSV", p.stats.InvSV || "-"], ["W", p.stats.W], ["LD", p.stats.LD], ["OC", p.stats.OC], ["Modelos", p.count]];
    boxes.forEach(([k, v]) => {
      const box = el("div", { class: "statbox" });
      box.appendChild(el("div", { text: k }));
      box.appendChild(el("div", { class: "v", text: String(v) }));
      sg.appendChild(box);
    });
    inner.appendChild(sg);
  });

  if (ds.ranged_weapons.length > 0) {
    const t = el("div", { text: "Armas de tiro:" });
    t.style.cssText = "font-size:11px;color:var(--text-sec);margin-top:4px;";
    inner.appendChild(t);
  }
  ds.ranged_weapons.forEach(w => inner.appendChild(renderWeaponLine(w)));

  dd.appendChild(inner);
  return dd;
}

function renderWeaponLine(w) {
  const line = el("div", { class: "wpn" });
  line.appendChild(el("b", { text: w.name }));
  line.appendChild(document.createTextNode(" — A:" + w.A + " BS:" + w.BS + " S:" + w.S + " AP:" + w.AP + " D:" + w.D + " "));
  (w.keywords || []).forEach(k => line.appendChild(el("span", { class: "kw", text: k })));
  // wargear_note: restrição de equipamento (ex: "1 por cada 10 modelos",
  // "substitui a arma X") — texto do próprio ficheiro de unidades, nunca
  // inventado aqui; só mostrado quando a datasheet o tiver.
  if (w.wargear_note) {
    line.appendChild(el("div", { text: "(" + w.wargear_note + ")", style: "font-size:11px;color:var(--text-sec);margin-top:2px;" }));
  }
  return line;
}

function leadersFor(ds) {
  return allDatasheets(library).filter(l =>
    l.faction === ds.faction && (l.leader_for || []).includes(ds.name) && remainingCount(l) > 0
  );
}
function supportersFor(ds) {
  return allDatasheets(library).filter(l =>
    l.faction === ds.faction && (l.support_for || []).includes(ds.name) && remainingCount(l) > 0
  );
}

// ---- Pontos (MFM v1.7) -------------------------------------------------------
// Nunca se multiplica por modelo: usa-se sempre o valor do tamanho exato
// (pointsBySize). Algumas unidades têm preço por ORDEM de unidade do mesmo
// datasheet no exército do jogador (pointsTiers: {"upTo":3|"from":4, "bySize":{}}).
// Fora de qualquer tabela, cai no preço base (`points`) e marca-se com "*".
const POINTS_VERSION = "MFM v1.7";
// "Pontos: MFM v1.7 (N de M confirmadas)" — conta as datasheets cujo pointsSource é do MFM v1.7.
const POINTS_CONFIRMED = (() => {
  const all = Object.keys(RAW_UNITS).reduce((acc, f) => acc.concat(RAW_UNITS[f]), []);
  return { confirmed: all.filter(u => /^MFM v1\.7/.test(u.pointsSource || "")).length, total: all.length };
})();
function dsPointsFor(ds, size, rank) {
  let table = ds.pointsBySize || null;
  if (ds.pointsTiers) {
    const tier = ds.pointsTiers.find(t => (t.upTo == null || rank <= t.upTo) && (t.from == null || rank >= t.from));
    if (tier) table = tier.bySize;
  }
  const exact = table ? table[String(size)] : undefined;
  return exact != null ? { points: exact, exact: true } : { points: ds.points, exact: false };
}
// Pontos de UMA unidade do jogador: soma dos componentes (líder, suporte, base);
// o escalão de cada componente depende de quantas unidades anteriores do jogador
// contêm o mesmo datasheet.
function unitPointsFor(player, unit) {
  const idx = player.units.indexOf(unit);
  const before = idx < 0 ? player.units : player.units.slice(0, idx);
  let total = 0, approx = false;
  unit.datasheetNames.forEach((name, i) => {
    const ds = findDatasheet(library, name);
    if (!ds) return;
    const rank = 1 + before.filter(u => u.datasheetNames.includes(name)).length;
    const size = unit.groups.filter(g => g.datasheetName === name).reduce((sum, g) => sum + g.initialCount, 0);
    const r = dsPointsFor(ds, size, rank);
    total += r.points;
    if (!r.exact && size !== squadSizing(ds).defaultTotal) approx = true;
  });
  return { points: total, approx };
}
// Estado gravado antigo pode ter um Support sozinho (inválido na 11ª): só avisa, não remove.
function supportAloneWarning(unit) {
  if (unit.datasheetNames.length !== 1) return null;
  const ds = findDatasheet(library, unit.datasheetNames[0]);
  return (ds && (ds.support_for || []).length && !(ds.leader_for || []).length) ? "Support sozinho — inválido na 11ª" : null;
}
function playerTotalPoints(player) {
  return player.units.reduce((sum, u) => sum + unitPointsFor(player, u).points, 0);
}
function unitPointsUnconfirmed(unit) {
  return unit.datasheetNames.map(n => findDatasheet(library, n)).filter(d => d && /^POR CONFIRMAR/.test(d.pointsSource || "")).map(d => d.name + ": " + d.pointsSource);
}
function addUnitToPlayer(playerKey, ds, opts) {
  opts = opts || {};
  const player = state.setup[playerKey];
  const leaderDs = opts.leaderDs || null;
  const supportDs = opts.supportDs || null;
  const sizing = squadSizing(ds);
  const requestedCount = (sizing.adjustable && opts.count != null) ? Math.max(sizing.fixedTotal + 1, opts.count) : null;
  const count = requestedCount != null ? Math.min(requestedCount, Math.max(0, remainingCount(ds))) : null;
  const neededTotal = count != null ? count : sizing.defaultTotal;
  if (neededTotal <= 0 || remainingCount(ds) < neededTotal || (leaderDs && remainingCount(leaderDs) <= 0) || (supportDs && remainingCount(supportDs) <= 0)) return;

  // woundsRemainingOnCurrent: wounds que faltam para matar o modelo "da
  // frente" do grupo — começa cheio (W) e persiste ENTRE ataques
  // diferentes, para unidades com W>1 e poucos modelos (vehicles/monsters)
  // não perderem dano parcial já sofrido de um ataque anterior.
  const groups = [];
  if (leaderDs) {
    groups.push({ key: "leader", label: leaderDs.name, datasheetName: leaderDs.name, stats: Object.assign({}, leaderDs.profiles[0].stats), liveCount: 1, initialCount: 1, woundsRemainingOnCurrent: leaderDs.profiles[0].stats.W });
  }
  if (supportDs) {
    groups.push({ key: "support", label: supportDs.name, datasheetName: supportDs.name, stats: Object.assign({}, supportDs.profiles[0].stats), liveCount: 1, initialCount: 1, woundsRemainingOnCurrent: supportDs.profiles[0].stats.W });
  }
  ds.profiles.forEach(p => {
    let liveCount = p.count;
    if (count != null && p === sizing.scalable) liveCount = count - sizing.fixedTotal;
    groups.push({ key: p.key, label: p.label, datasheetName: ds.name, stats: Object.assign({}, p.stats), liveCount, initialCount: liveCount, woundsRemainingOnCurrent: p.stats.W });
  });

  const datasheetNames = [leaderDs, supportDs, ds].filter(Boolean).map(d => d.name);
  let baseLabel = [leaderDs, supportDs, ds].filter(Boolean).map(d => d.name).join(" + ");
  const customCount = count != null && count !== sizing.defaultTotal;
  if (customCount) baseLabel += " (" + count + ")";

  const dedupeKey = datasheetNames.join("|");
  const existing = player.units.filter(u => u.datasheetNames.join("|") === dedupeKey).length;
  const isSquadLike = leaderDs != null || supportDs != null || sizing.defaultTotal > 1;
  const needsNumber = existing > 0 || isSquadLike;

  // Pontos: ver dsPointsFor/unitPointsFor (tamanho exato + escalão por ordem de
  // unidade). O valor guardado aqui é o de agora; o ecrã e o total recalculam
  // sempre (a ordem das unidades pode mudar).
  const inst = {
    id: nextId(),
    datasheetNames,
    faction: ds.faction,
    label: baseLabel + (needsNumber ? " #" + (existing + 1) : ""),
    points: 0,
    battleshocked: false,
    disrupted: false,
    groups,
  };
  player.units.push(inst);
  const pr = unitPointsFor(player, inst);
  inst.points = pr.points;
  inst.pointsApprox = pr.approx;
}

function renderPlayerColumn(side, player) {
  const card = el("div", { class: "card" });
  const pickerKey = "pickerOpen" + side;
  const factionKey = "pickerFaction" + side;

  const f = el("div", { class: "field" });
  f.appendChild(el("label", { text: "Nome do jogador (" + side + ")" }));
  const nameInput = el("input", { type: "text", placeholder: "Jogador " + side });
  nameInput.value = player.name;
  nameInput.oninput = e => { player.name = e.target.value; };
  f.appendChild(nameInput);
  card.appendChild(f);

  const detected = playerFactionLabel(player);
  card.classList.add("player-card");
  styleFactionTopBorder(card, detected);
  const row = el("div", { class: "row" });
  row.style.marginBottom = "10px";
  row.appendChild(el("label", { text: "Facção detetada", style: "margin:0" }));
  const detectedBadge = el("span", { class: "faction-badge", text: detected });
  styleFactionBadge(detectedBadge, detected);
  row.appendChild(detectedBadge);
  card.appendChild(row);

  const totalPoints = playerTotalPoints(player);
  const listRow = el("div", { class: "row" });
  listRow.appendChild(el("label", { text: "Unidades escolhidas para o campo de batalha (" + player.units.length + ")", style: "margin:0" }));
  if (player.units.length > 0) listRow.appendChild(el("span", { class: "faction-badge", text: totalPoints + " pts" }));
  card.appendChild(listRow);
  if (player.units.length === 0) card.appendChild(el("div", { class: "empty", text: "Nenhuma unidade escolhida ainda" }));
  player.units.forEach(u => {
    const ui = el("div", { class: "unit-instance" });
    styleFactionLeftBorder(ui, u.faction);
    const r = el("div", { class: "row" });
    const nameField = el("input", { type: "text" });
    nameField.value = u.label; nameField.style.fontSize = "13px";
    nameField.oninput = e => { u.label = e.target.value; };
    r.appendChild(nameField);
    const uPts = unitPointsFor(player, u);
    const uUnconf = unitPointsUnconfirmed(u);
    const ptsSpan = el("span", { text: uPts.points + " pts" + (uPts.approx ? "*" : "") + (uUnconf.length ? " ⚠️" : ""), style: "font-size:11px;color:var(--text-sec);white-space:nowrap;" });
    if (uUnconf.length) ptsSpan.title = "Pontos por confirmar no MFM — " + uUnconf.join(" | ");
    r.appendChild(ptsSpan);
    if (u.battleshocked) r.appendChild(renderBattleshockBadge());
    if (u.disrupted) r.appendChild(renderDisruptedBadge());
    r.appendChild(el("button", { class: "small", text: "✕", onclick: () => { player.units = player.units.filter(x => x.id !== u.id); render(); } }));
    ui.appendChild(r);
    if (supportAloneWarning(u)) {
      ui.appendChild(el("div", { class: "support-alone-warning", text: "⚠️ " + supportAloneWarning(u) + " (só pode existir anexado a " + findDatasheet(library, u.datasheetNames[0]).support_for.join(" / ") + ")", style: "font-size:11px;color:var(--gold);font-weight:600;margin-bottom:4px;" }));
    }
    if (uUnconf.length) {
      ui.appendChild(el("div", { text: "⚠️ pontos por confirmar no MFM (" + uUnconf.join(" | ") + ")", style: "font-size:10px;color:var(--gold);margin-bottom:4px;" }));
    }
    if (uPts.approx) {
      ui.appendChild(el("div", { text: "*pontos listados para a composição padrão da datasheet, não escalam com o nº de modelos ajustado", style: "font-size:10px;color:var(--text-sec);margin-bottom:4px;" }));
    }
    u.groups.forEach(g => {
      const gr = el("div", { class: "row" }); gr.style.marginBottom = "4px";
      const span = el("span", { text: (u.groups.length > 1 ? g.label : "Modelos vivos") + " (de " + g.initialCount + ")" });
      span.style.cssText = "font-size:11px;color:var(--text-sec);";
      gr.appendChild(span);
      const numIn = el("input", { type: "number" }); numIn.style.width = "60px";
      numIn.value = g.liveCount;
      numIn.min = "0"; numIn.max = String(g.initialCount);
      numIn.oninput = e => {
        g.liveCount = Math.max(0, Math.min(g.initialCount, parseInt(e.target.value) || 0));
        // Correção manual aqui não sabe o estado parcial do modelo atual —
        // repõe a wounds cheias em vez de arriscar um número inconsistente
        // (para vehicles/monsters, ajusta depois na tab "Estado do Jogo").
        g.woundsRemainingOnCurrent = g.stats.W;
      };
      gr.appendChild(numIn);
      ui.appendChild(gr);
    });
    ui.appendChild(el("div", { text: "Este número regista baixas durante o jogo — para mudar o tamanho do esquadrão, remove (✕) e adiciona de novo com a quantidade certa.", style: "font-size:10px;color:var(--text-sec);margin-top:2px;" }));
    card.appendChild(ui);
  });

  const toggleBtn = el("button", { class: "primary", text: state.ui[pickerKey] ? "Fechar seleção" : "+ Escolher unidade" });
  toggleBtn.style.cssText = "width:100%;margin-top:8px;";
  toggleBtn.onclick = () => { state.ui[pickerKey] = !state.ui[pickerKey]; render(); };
  card.appendChild(toggleBtn);

  if (state.ui[pickerKey]) {
    card.appendChild(renderUnitPicker(side, player, factionKey, detected));
  }

  return card;
}

function renderUnitPicker(side, player, factionKey, lockedFaction) {
  const wrap = el("div");
  wrap.style.marginTop = "8px";

  const isLocked = FACTIONS.some(f => f.label === lockedFaction);

  if (isLocked) {
    wrap.appendChild(el("div", { class: "step-hint", text: "A mostrar só " + lockedFaction + " — a facção deste jogador já ficou definida pela primeira unidade escolhida." }));
  } else {
    const filterRow = el("div", { class: "row" });
    filterRow.style.marginBottom = "6px";
    const filterSelect = el("select");
    [["all", "Todas as facções"]].concat(FACTIONS.map(f => [f.label, f.label])).forEach(([val, label]) => {
      const o = el("option", { value: val, text: label });
      if (state.ui[factionKey] === val) o.selected = true;
      filterSelect.appendChild(o);
    });
    filterSelect.onchange = e => { state.ui[factionKey] = e.target.value; render(); };
    filterRow.appendChild(filterSelect);
    wrap.appendChild(filterRow);
  }

  const picker = el("div", { class: "ds-picker" });
  const filter = isLocked ? lockedFaction : state.ui[factionKey];
  const list = allDatasheets(library).filter(ds => filter === "all" || ds.faction === filter);
  const playerKey = player === state.setup.playerA ? "playerA" : "playerB";
  list.forEach(ds => picker.appendChild(renderDsPickerItem(ds, player, playerKey)));
  wrap.appendChild(picker);

  return wrap;
}

function renderDsPickerItem(ds, player, playerKey) {
  const sizing = squadSizing(ds);
  const remaining = remainingCount(ds);
  const hasLimit = BOX_LIMITS[ds.name] !== undefined;
  const minViable = sizing.adjustable ? (sizing.fixedTotal + 1) : sizing.defaultTotal;
  const exhausted = remaining < minViable;

  const item = el("div", { class: "ds-item" });
  item.style.flexWrap = "wrap";
  const sizeLabel = ds.profiles.length > 1
    ? ds.profiles.map(p => p.label + " x" + p.count).join(" + ")
    : "x" + sizing.defaultTotal;
  const availabilityText = hasLimit ? (!exhausted ? ", " + remaining + " disponível(eis) na caixa" : ", esgotado na caixa") : "";
  const nameRow = el("div", { class: "ds-name-row" });
  nameRow.appendChild(renderUnitPhoto(ds));
  const nameSpan = el("span", { text: ds.name + " (" + sizeLabel + availabilityText + ")" });
  if (exhausted) nameSpan.style.color = "var(--text-sec)";
  nameRow.appendChild(nameSpan);
  item.appendChild(nameRow);

  if (exhausted) {
    item.appendChild(el("span", { text: "Esgotado", class: "faction-badge", style: "font-size:11px;" }));
    return item;
  }

  // Bug F (regra 4): um Support só pode existir anexado — não se adiciona sozinho.
  if ((ds.support_for || []).length > 0 && !(ds.leader_for || []).length) {
    item.appendChild(el("span", { text: "Support: só pode ser anexado (escolhe-o como \"suporte\" ao adicionar " + ds.support_for.join(" / ") + ")", class: "faction-badge", style: "font-size:11px;" }));
    return item;
  }
  const eligibleLeaders = leadersFor(ds);
  const eligibleSupports = supportersFor(ds);
  let leaderName = "";
  let supportName = "";
  let count = Math.min(sizing.defaultTotal, remaining);

  if (eligibleLeaders.length > 0) {
    const leaderSelect = el("select");
    leaderSelect.style.width = "auto";
    leaderSelect.appendChild(el("option", { value: "", text: "Sem líder" }));
    eligibleLeaders.forEach(l => leaderSelect.appendChild(el("option", { value: l.name, text: "+ " + l.name })));
    leaderSelect.onchange = e => { leaderName = e.target.value; };
    item.appendChild(leaderSelect);
  }

  if (eligibleSupports.length > 0) {
    const supportSelect = el("select");
    supportSelect.style.width = "auto";
    supportSelect.appendChild(el("option", { value: "", text: "Sem suporte" }));
    eligibleSupports.forEach(l => supportSelect.appendChild(el("option", { value: l.name, text: "+ " + l.name + " (suporte)" })));
    supportSelect.onchange = e => { supportName = e.target.value; };
    item.appendChild(supportSelect);
  }

  if (sizing.adjustable) {
    const minCount = sizing.fixedTotal + 1;
    const sizeWrap = el("div");
    sizeWrap.style.cssText = "flex-basis:100%;";
    sizeWrap.appendChild(el("label", { text: "Tamanho deste esquadrão (" + minCount + "–" + remaining + "):", style: "margin:0 0 2px;" }));
    const countRow = el("div", { style: "display:flex;align-items:center;gap:8px;" });
    const countInput = el("input", { type: "number" });
    countInput.style.width = "56px";
    countInput.value = count;
    countInput.min = String(minCount);
    countInput.max = String(remaining);
    countInput.oninput = e => { count = Math.max(minCount, Math.min(remaining, parseInt(e.target.value) || minCount)); };
    countRow.appendChild(countInput);
    // hasLimit (definido mais abaixo, mas já sabido aqui): se a caixa tem
    // limite e ainda sobra mais do que o mínimo depois deste esquadrão,
    // lembra que dá para voltar a "Adicionar" e formar vários esquadrões
    // mais pequenos em vez de um só — pedido explícito do utilizador
    // (ex: 2 esquadrões de 10 Termagants em vez de 1 de 20).
    if (BOX_LIMITS[ds.name] !== undefined) {
      countRow.appendChild(el("span", { text: "de " + BOX_LIMITS[ds.name] + " na caixa — repete \"Adicionar\" para vários esquadrões mais pequenos", style: "font-size:11px;color:var(--text-sec);" }));
    }
    sizeWrap.appendChild(countRow);
    item.appendChild(sizeWrap);
  }

  const addBtn = el("button", { class: "small primary", text: "Adicionar" });
  addBtn.onclick = () => {
    const leaderDs = leaderName ? findDatasheet(library, leaderName) : null;
    const supportDs = supportName ? findDatasheet(library, supportName) : null;
    addUnitToPlayer(playerKey, ds, { leaderDs, supportDs, count: sizing.adjustable ? count : null });
    render();
  };
  item.appendChild(addBtn);

  return item;
}

// ---------------------------------------------------------------------------
// SHOOTING PHASE — ciclo de ataque (steps 1-11 do prompt)
// ---------------------------------------------------------------------------
function allInstances() {
  const a = state.setup.playerA.units.map(u => Object.assign({}, u, { owner: "A", ownerName: state.setup.playerA.name || "Jogador A" }));
  const b = state.setup.playerB.units.map(u => Object.assign({}, u, { owner: "B", ownerName: state.setup.playerB.name || "Jogador B" }));
  return a.concat(b);
}
function findInstance(id) { return allInstances().find(u => String(u.id) === String(id)); }
// allInstances()/findInstance() devolvem uma CÓPIA superficial (owner/
// ownerName juntados) — dá para mutar u.groups[].liveCount porque o array é
// partilhado por referência, mas atribuir u.battleshocked = ... na cópia
// nunca chegaria ao estado real. Para isso, ir buscar a unidade verdadeira.
function findRealUnit(id) {
  for (const p of [state.setup.playerA, state.setup.playerB]) {
    const u = p.units.find(x => String(x.id) === String(id));
    if (u) return u;
  }
  return null;
}
// DEATH SCREAM (Screamer-Killer) e habilidades semelhantes: ability de
// UNIDADE (não de arma) que só se aplica na Shooting Phase, detetada num
// campo estruturado próprio da datasheet (deathScreamOnHit) — nunca por
// procurar texto livre em "abilities".
function deathScreamAbility(attacker, phaseKey) {
  if (phaseKey !== "shooting") return null;
  for (const name of attacker.datasheetNames) {
    const ds = findDatasheet(library, name);
    if (ds && ds.deathScreamOnHit) return ds.deathScreamOnHit;
  }
  return null;
}
// DISRUPTION BOMBARDMENT (Barbgaunts) e semelhantes: mesmo padrão do Death
// Scream (campo estruturado, só Shooting Phase), mas sem teste — o efeito
// aplica-se automaticamente a quem for atingido, sem roll nenhum.
function disruptionAbility(attacker, phaseKey) {
  if (phaseKey !== "shooting") return null;
  for (const name of attacker.datasheetNames) {
    const ds = findDatasheet(library, name);
    if (ds && ds.disruptedOnHit) return ds.disruptedOnHit;
  }
  return null;
}

function renderAttackCycle(phaseKey) {
  const wrap = el("div");
  const c = state.cycle;
  const instances = allInstances();
  const hitStat = phaseKey === "fight" ? "WS" : "BS";
  const weaponLabel = phaseKey === "fight" ? "arma (combate)" : "arma (tiro)";

  wrap.appendChild(renderStratagemsCard(phaseKey));
  const stratOnceCard = renderOnceAbilitiesCard("stratagem", "Abilities \"once per battle round\" ligadas a stratagems");
  if (stratOnceCard) wrap.appendChild(stratOnceCard);
  if (phaseKey === "fight") {
    wrap.appendChild(renderFightSequenceCard());
    const combatOnceCard = renderOnceAbilitiesCard("combat", "Abilities \"once per battle\" ligadas a combate");
    if (combatOnceCard) wrap.appendChild(combatOnceCard);
  }
  if (phaseKey === "shooting") {
    const shootOnceCard = renderOnceAbilitiesCard("shooting", "Abilities \"once per battle\" ligadas a tiro");
    if (shootOnceCard) wrap.appendChild(shootOnceCard);
  }

  if (instances.length === 0 && c.step === 0) {
    wrap.appendChild(el("div", { class: "empty", text: 'Ainda não há unidades configuradas. Vai ao separador "Setup" e adiciona unidades aos dois jogadores primeiro.' }));
  }

  if (c.step === 0) {
    wrap.appendChild(renderPicker(instances, phaseKey));
    return wrap;
  }

  const attacker = findInstance(c.attackerId);
  const attackerWeapons = attacker ? weaponsForPhase(attacker, phaseKey) : [];
  const rawWeapon = attacker && c.weaponIdx !== "" ? attackerWeapons[c.weaponIdx] : null;
  const target = findInstance(c.targetId);
  const weapon = chargeBonusWeapon(meleeStateWeapon(attacker, conditionalWeaponKeywords(attacker, rawWeapon, target), phaseKey), c, phaseKey, attacker);
  if (!attacker || !weapon || !target) { c.step = 0; return renderAttackCycle(phaseKey); }
  // BOSS' AMMO RUNT (Warboss): 1x por batalha por unidade, ao ser selecionada
  // para disparar, os ataques ranged DESTE modelo têm +1 ao hit roll — entra
  // na soma de modificadores ao hit roll (limitada a ±1). A decisão é por
  // ativação (unidade+fase); só se pergunta se ainda não foi gasta.
  // Pode haver mais de uma ability deste tipo na mesma unidade (Ammo Runts dos
  // Boyz: "a unidade"; Boss' Ammo Runt do Warboss: "este modelo") — cada uma tem
  // o seu próprio uso por batalha e a sua própria pergunta por ativação.
  const ammoRunts = [].concat(...attacker.datasheetNames.map(name => {
    const dsA = findDatasheet(library, name);
    if (!dsA || !datasheetLiveInUnit(attacker, dsA.name)) return [];
    return (dsA.onceAbilities || []).map((ability, idx) => ({ ability, idx, ds: dsA })).filter(x =>
      (x.ability.effect === "hitRollBonusRanged" && phaseKey === "shooting" && (x.ability.applies === "unit" || weapon.sourceDatasheet === x.ds.name)) ||
      (x.ability.effect === "finestHour" && phaseKey === "fight" && weapon.sourceDatasheet === x.ds.name)
    ).map(x => ({ ability: x.ability, key: onceAbilityKey(attacker, x.ds, x.idx), actKey: phaseInstanceKey() + "-" + attacker.id + "-" + x.ds.name, name: x.ability.text.split(":")[0] }));
  }));
  const ammoRuntPending = c.snap ? null : ammoRunts.find(r => state.game.ammoRuntChoice[r.actKey] === undefined && !isOnceAbilityUsed(r.key, r.ability)) || null;
  const ammoRuntActive = ammoRunts.filter(r => state.game.ammoRuntChoice[r.actKey] === "yes");
  const ammoRuntAvailable = !!ammoRuntPending;
  const ammoRuntBonusValue = ammoRuntActive.filter(r => r.ability.effect === "hitRollBonusRanged").reduce((sum, r) => sum + r.ability.value, 0);
  // HAIL OF BOLTS (Intercessor Squad): ao ser selecionada para disparar,
  // escolhe até 1 unidade inimiga visível; os Bolt rifles contra ela têm +2 A.
  // A app não sabe qual foi escolhida — pergunta 1x por alvo (a escolha fica
  // registada por ativação; recusar não impede escolher outro alvo depois).
  const hailDs = phaseKey === "shooting"
    ? attacker.datasheetNames.map(n => findDatasheet(library, n)).find(d => d && d.hailOfBolts && d.hailOfBolts.weapon === weapon.name && datasheetLiveInUnit(attacker, d.name))
    : null;
  const hailInfo = hailDs ? { hb: hailDs.hailOfBolts, key: hailKey(attacker) } : null;
  const hailState = hailInfo ? ((state.game.hailChoice || {})[hailInfo.key] || { chosen: null, declined: {} }) : null;
  const hailNeedsAsk = !!hailInfo && hailState.chosen == null && !hailState.declined[target.id];
  const hailApplied = !!hailInfo && hailState.chosen != null && String(hailState.chosen) === String(target.id);
  // Might Is Right: pergunta "fez charge move?" quando a arma tem chargeBonus.
  const chargeBonusInfo = (phaseKey === "fight" && (findDatasheet(library, weapon.sourceDatasheet) || {}).chargeBonus) || null;
  // Nome a mostrar na badge "quem rola" de cada passo — sempre o jogador
  // dono da unidade + a unidade em si, para nunca haver dúvida.
  const attackerRollerName = attacker.ownerName + " (" + unitLiveLabel(attacker) + ")";
  const defenderRollerName = target.ownerName + " (" + unitLiveLabel(target) + ")";

  const banner = el("div", { class: "card" });
  banner.style.cssText = "background:var(--surface2);font-size:12px;";
  banner.appendChild(document.createTextNode(""));
  const b1 = el("b", { text: unitLiveLabel(attacker) });
  banner.appendChild(b1);
  banner.appendChild(document.createTextNode(" (" + weapon.name + ") atinge "));
  banner.appendChild(el("b", { text: unitLiveLabel(target) }));
  const resetBtn = el("button", { class: "small", text: "reiniciar" });
  resetBtn.style.float = "right";
  resetBtn.onclick = () => { state.cycle = emptyCycle(); render(); };
  banner.appendChild(resetBtn);
  weaponKeywordNotes(weapon).forEach(n => {
    banner.appendChild(el("div", { text: "ℹ️ [" + n.keyword + "] " + n.text, style: "font-size:11px;color:var(--text-sec);margin-top:6px;clear:both;" }));
  });
  if (weapon.wargear_note) {
    banner.appendChild(el("div", { text: "ℹ️ " + weapon.wargear_note, style: "font-size:11px;color:var(--text-sec);margin-top:6px;clear:both;" }));
  }
  if (hailApplied) {
    banner.appendChild(el("div", { text: "🎯 Hail of Bolts ativo: " + weapon.name + " com +" + hailInfo.hb.attacks + " Attacks contra esta unidade.", style: "font-size:11px;color:var(--gold);margin-top:6px;clear:both;" }));
  }
  if (weapon.devastatingWoundsExceptTargets) {
    const dwOff = weapon.devastatingWoundsExceptTargets.some(k => targetHasUnitKeyword(target, k));
    banner.appendChild(el("div", { text: "ℹ️ DEVASTATING WOUNDS não vale contra " + weapon.devastatingWoundsExceptTargets.join("/") + " — neste alvo: " + (dwOff ? "inativo" : "ATIVO") + ".", style: "font-size:11px;color:var(--text-sec);margin-top:6px;clear:both;" }));
  }
  if (weapon.devastatingWoundsOnlyTargets) {
    const dwOn = weapon.devastatingWoundsOnlyTargets.some(k => targetHasUnitKeyword(target, k));
    banner.appendChild(el("div", { text: "ℹ️ DEVASTATING WOUNDS só contra " + weapon.devastatingWoundsOnlyTargets.join("/") + " — neste alvo: " + (dwOn ? "ATIVO" : "inativo") + ".", style: "font-size:11px;color:var(--text-sec);margin-top:6px;clear:both;" }));
  }
  const symb = state.game.symbioticTarget;
  if (symb && symb.key === phaseInstanceKey() && attacker.faction === "Tyranids" && String(symb.targetId) === String(target.id)) {
    banner.appendChild(el("div", { text: "🎯 Symbiotic Targeting ativo contra esta unidade: podes repetir um hit roll de 1 (só até ao fim desta fase).", style: "font-size:11px;color:var(--gold);margin-top:6px;clear:both;" }));
  }
  wrap.appendChild(banner);

  const isTorrent = phaseKey === "shooting" && hasKeyword(weapon, "TORRENT");
  const isDevWounds = hasKeyword(weapon, "DEVASTATING WOUNDS") && !(weapon.devastatingWoundsExceptTargets || []).some(k => targetHasUnitKeyword(target, k)) && (!weapon.devastatingWoundsOnlyTargets || weapon.devastatingWoundsOnlyTargets.some(k => targetHasUnitKeyword(target, k)));
  // c.snap (15.09, Fire Overwatch): só acerta com 6 natural e sem rerolls. Esse 6 é um critical hit (05.01): LETHAL e SUSTAINED HITS contam.
  const sustainedX = !isTorrent && hasKeyword(weapon, "SUSTAINED HITS") && !(weapon.sustainedHitsExceptTargets || []).some(k => targetHasUnitKeyword(target, k)) ? keywordValue(weapon, "SUSTAINED HITS") : null;
  // HEAVY: +1 ao hit roll se a unidade não se moveu mais de 3" este turno —
  // condição física respondida pelo jogador antes do passo de hits.
  const isHeavy = !isTorrent && hasKeyword(weapon, "HEAVY");
  const heavyBonus = (isHeavy && c.heavyStationary === true) ? 1 : 0;
  // Bónus permanentes e incondicionais de UNIDADE em melee (Might Is Right
  // do Warboss: +1 to hit; Litany of Hate do Chaplain: +1 to wound) — como
  // não dependem de nada físico/condicional, a app aplica-os sozinha, ao
  // contrário de HEAVY (precisa de confirmar que não moveu).
  const meleeHitBonusValue = phaseKey === "fight" ? unitAuraBonus(attacker, "meleeHitBonus") : 0;
  const meleeWoundBonusValue = phaseKey === "fight" ? unitAuraBonus(attacker, "meleeWoundBonus") : 0;
  // DAMAGED (Haruspex/Exocrine): com poucas wounds restantes no modelo, -1 ao
  // hit roll — a app já sabe as wounds restantes, por isso aplica sozinha.
  // PSYCHOLOGICAL SABOTEUR (Neurolictor): aura a 12" (distância física — a
  // app pergunta). Só se pergunta quando os factos que a app conhece já a
  // tornam possível: a unidade atacante está Battle-shocked com um Neurolictor
  // inimigo em jogo (-1 hit), ou o atacante é Tyranids e o alvo está
  // Battle-shocked com um Neurolictor amigo em jogo (+1 wound).
  const hasSaboteur = u => totalLive(u) > 0 && u.datasheetNames.some(n => { const d = findDatasheet(library, n); return d && d.psychologicalSaboteur; });
  const sabHitCandidate = !!attacker.battleshocked && allInstances().some(u => u.owner !== attacker.owner && hasSaboteur(u));
  const sabWoundCandidate = attacker.faction === "Tyranids" && !!target.battleshocked && allInstances().some(u => u.owner === attacker.owner && hasSaboteur(u));
  const sabHitPenaltyValue = (sabHitCandidate && c.saboteurHit === true) ? 1 : 0;
  const sabWoundBonusValue = (sabWoundCandidate && c.saboteurWound === true) ? 1 : 0;
  // NODE LASH (Neurotyrant, "while this model is leading a unit"): cada ataque de
  // um modelo da unidade liderada tem +1 ao hit roll; +1 ao wound roll também se
  // o alvo estiver Battle-shocked (a app pergunta). Ambos entram nas somas ±1.
  const nodeLashDs = attacker.datasheetNames.map(n => findDatasheet(library, n)).find(d => d && d.nodeLash && !leadingBlocked(attacker, d, "nodeLash") && datasheetLiveInUnit(attacker, d.name));
  const nodeLashHitValue = nodeLashDs ? nodeLashDs.nodeLash.hit : 0;
  const nodeLashWoundCandidate = !!nodeLashDs && !!nodeLashDs.nodeLash.woundVsBattleshocked;
  const nodeLashWoundValue = (nodeLashWoundCandidate && c.nodeLashWound === true) ? nodeLashDs.nodeLash.woundVsBattleshocked : 0;
  // Bolter Discipline (Intercessors) e semelhantes: +1 ao acertar sob uma condição da mesa.
  const askHitDs = attacker.datasheetNames.map(n => findDatasheet(library, n)).find(d => d && d.askHitBonus && d.askHitBonus.phase === phaseKey && datasheetLiveInUnit(attacker, d.name)) || null;
  const askHitValue = (askHitDs && !isTorrent && c.askHitAnswer === true) ? askHitDs.askHitBonus.value : 0;
  // LANCE: +1 ao ferir se fez charge neste turno.
  const isLance = phaseKey === "fight" && hasKeyword(weapon, "LANCE");
  const lanceValue = (isLance && c.chargedThisTurn === true) ? 1 : 0;
  const unitChargeAttacks = phaseKey === "fight" ? meleeAttacksOnChargeFor(attacker) : null;
  const synapseAnswer = phaseKey === "fight" ? synapseStatus(attacker, (state.game.synapseNear || {})[synapseKey(attacker)]) : false;
  const rerollWoundsDs = phaseKey === "fight" && atOrBelowHalf(attacker)
    ? attacker.datasheetNames.map(n => findDatasheet(library, n)).find(d => d && d.rerollWoundsMeleeAtHalf && datasheetLiveInUnit(attacker, d.name)) : null;
  const suppressedPenaltyValue = attacker.suppressedBy ? 1 : 0;
  const engagedEnemyNow = phaseKey === "shooting" ? engagedEnemyOf(attacker) : null;
  const engagedPenaltyValue = (engagedEnemyNow && weaponSourceIsMV(weapon) && !isCloseQuarters(weapon)) ? 1 : 0;
  const damagedPenaltyValue = (() => {
    const g = attackingGroupsFor(attacker, weapon).find(gr => gr.liveCount > 0);
    const dsD = g && findDatasheet(library, g.datasheetName);
    const d = dsD && dsD.damaged;
    if (d && g.woundsRemainingOnCurrent != null && g.woundsRemainingOnCurrent <= d.maxWounds) return d.hitPenalty;
    return 0;
  })();
  // Lethal Hits condicional a ter carregado este turno (ability de
  // unidade, ex: Vanguard Assault) — só relevante em combate corpo a corpo.
  const chargeLethalHitsText = chargeLethalHitsAbility(weapon, phaseKey, attacker);
  // LETHAL HITS: keyword da própria arma (opcionalmente só contra alvos SEM
  // certas keywords de unidade — ex: Warboss "non-MONSTER/VEHICLE", campo
  // lethalHitsExceptTargets) OU a ability condicional a charge (Vanguard).
  const weaponLethalHits = hasKeyword(weapon, "LETHAL HITS") && !(weapon.lethalHitsExceptTargets || []).some(k => targetHasUnitKeyword(target, k));
  const bustedLethal = !!(state.game.busted && state.game.busted.turn === turnIndex() && String(state.game.busted.targetId) === String(target.id) && datasheetHasUnitKeyword(weapon.sourceDatasheet, "SPEED FREEKS"));
  const lethalHitsActive = (weaponLethalHits || bustedLethal || (!!chargeLethalHitsText && c.chargedThisTurn === true));
  // ANTI-X Y+: se o alvo tiver a keyword X (confirmado automaticamente via
  // datasheet, nunca perguntado — não depende de nada físico na mesa),
  // qualquer wound roll ≥ Y é sempre critical wound, mesmo abaixo do
  // threshold normal de ferir. Por isso baixa o threshold efetivo de ferir
  // e (se relevante) o threshold de "o que conta como crítico".
  const antiInfo = parseAntiKeyword(weapon);
  const antiApplies = !!(antiInfo && targetHasUnitKeyword(target, antiInfo.targetKeyword));
  const critThreshold = antiApplies ? Math.min(6, antiInfo.threshold) : 6;
  const hitThreshold = parseThreshold(toHitValue(weapon, phaseKey));
  // Dois níveis, tal como nas regras (11ª): (1) a CARACTERÍSTICA BS/WS pode
  // ser alterada sem limite (cobertura, Plunging Fire — c.bsAdjust); (2) o
  // HIT ROLL nunca é modificado mais de -1/+1 no TOTAL, seja qual for o nº
  // de fontes — por isso a soma de todos os modificadores ao roll (manual +
  // heavyBonus + meleeHitBonusValue − damaged/suppressed/engaged/sabHit)
  // é travada a ±1 aqui, num só sítio. O BS entra sem corte intermédio (um
  // BS melhorado abaixo de 2+ ainda conta para o roll) e só o resultado
  // final é limitado a 2+ (1 natural falha sempre) / 7 (auto-falha).
  const hitRollModifiersRaw = c.hitAdjust + heavyBonus + ammoRuntBonusValue + askHitValue + meleeHitBonusValue + nodeLashHitValue - damagedPenaltyValue - suppressedPenaltyValue - engagedPenaltyValue - sabHitPenaltyValue;
  const hitRollModifiersTotal = Math.max(-1, Math.min(1, hitRollModifiersRaw));
  const effHitThreshold = hitThreshold === null ? null : c.snap ? 6 : Math.max(2, Math.min(7, hitThreshold - c.bsAdjust - hitRollModifiersTotal));
  // Toughness da unidade-alvo (regra 19.02): a mais alta entre os BODYGUARDS
  // vivos. A do leader/support só conta quando já não há bodyguards vivos.
  const targetLiveGroups = target.groups.filter(g => g.liveCount > 0);
  const targetBodyguards = targetLiveGroups.filter(g => g.key !== "leader" && g.key !== "support");
  const toughnessGroups = targetBodyguards.length ? targetBodyguards : (targetLiveGroups.length ? targetLiveGroups : target.groups);
  const targetT = Math.max(...toughnessGroups.map(g => Number(g.stats.T)));
  const rawWoundT = woundThreshold(weapon.S, targetT);
  const woundT = antiApplies ? Math.min(rawWoundT, antiInfo.threshold) : rawWoundT;
  // Regra 11ª: um wound roll nunca é modificado mais de -1/+1 no TOTAL,
  // seja qual for o nº de fontes — por isso a SOMA de todos os modificadores
  // (ajuste manual + bónus automáticos, incluindo futuros) é travada a ±1
  // aqui, num único sítio. Não afeta critThreshold (Anti-X usa o dado não
  // modificado).
  // Duty Eternal (Redemptor): -1 a ferir se a Strength do ataque for maior que a Toughness da unidade.
  const strongerDs = target.groups.filter(g => g.liveCount > 0).map(g => findDatasheet(library, g.datasheetName)).find(d => d && d.woundPenaltyIfStronger);
  const strongerPenalty = strongerDs && Number(weapon.S) > targetT ? 1 : 0;
  const woundModifiersRaw = c.woundAdjust + lanceValue + meleeWoundBonusValue + sabWoundBonusValue + nodeLashWoundValue - strongerPenalty;
  const woundModifiersTotal = Math.max(-1, Math.min(1, woundModifiersRaw));
  const effWoundThreshold = adjustedThreshold(woundT, woundModifiersTotal);

  // Abilities de UNIDADE que dão InvSv a toda a unidade (ex: Bannernob)
  // aplicam-se a TODOS os grupos do alvo, não só ao grupo que já tem InvSV
  // na própria datasheet — mesmo princípio do Feel No Pain.
  const invSvAura = invSvAuraFor(target);
  // c.saveAdjust (cobertura, stratagems, etc.) só modifica a armour save
  // (Sv+AP) — nunca a Invulnerable Save, que "nunca é modificada pela AP"
  // (core_rules_reference.md) nem por nada mais que a modifique através
  // dela. Sem limite de ±1 (isso aplica-se ao BS/WS, não ao save, na 11ª
  // edição) — só o piso de 2+ (um 1 natural falha sempre), já garantido
  // por adjustedThreshold(). Depois usa-se sempre o melhor dos dois.
  function effSaveFor(group) {
    const sv = parseThreshold(group.stats.SV);
    let inv = parseThreshold(group.stats.InvSV);
    if (invSvAura && (inv === null || invSvAura.value < inv)) inv = invSvAura.value;
    const ap = Math.abs(weapon.AP || 0);
    let eff = adjustedThreshold(sv + ap, c.saveAdjust);
    if (inv !== null && inv < eff) eff = inv;
    return eff;
  }
  const liveGroups = target.groups.filter(g => g.liveCount > 0);
  const defaultSaveGroup = liveGroups[0] || target.groups[0];
  const saveThreshold = effSaveFor(defaultSaveGroup);
  const dmgInfo = parseDamage(weapon.D);
  const attackIsFixed = typeof weapon.A === "number";
  // Quantos modelos da unidade atacante disparam/lutam com esta arma —
  // perguntado no início do step 1 (ver abaixo); enquanto não confirmado,
  // usa-se 1 como placeholder inofensivo (não afeta nada visível antes de
  // a pergunta aparecer).
  const modelsAttacking = c.modelsAttacking || 1;
  const attacksBonus = computeAttacksBonus(weapon, c, modelsAttacking);
  const meltaBonus = computeDamageBonus(weapon, c);
  const attacksMax = maxOfDiceNotation(weapon.A) * modelsAttacking;

  // Attacks variável (ex: D3, D6, D6+3) tem SEMPRE de ser resolvido com um
  // roll próprio antes do hit roll — mesmo sem nenhum bónus a somar (bug
  // corrigido: antes só perguntava isto quando havia bónus de RAPID FIRE/
  // CLEAVE/BLAST a somar, e nos outros casos assumia o valor MÁXIMO da
  // notação como se fosse sempre esse, ex: tratava "D6" como "6" fixo). Com
  // vários modelos a disparar, cada um rola o seu dado e o total é a soma —
  // o campo aceita isso (é 1 valor só a introduzir), o aviso "🎲 Lança N
  // dados" mostra quantos dados físicos lançar (=modelsAttacking), não o
  // máximo teórico da soma.
  const needsAttacksRollStep = !attackIsFixed;

  // "Corrigir passo anterior" — nunca apaga o valor já confirmado do passo
  // a que se volta (fica pré-preenchido para editar), só invalida os
  // sub-valores que dependem dele (ex: quantos hits eram crítico já não
  // faz sentido se o nº de hits vai mudar).
  const backToHits = () => {
    c.step = 1;
    c.sustainedHits = null;
    c.lethalHitCrits = null;
    render();
  };
  const backToWounds = () => {
    c.step = 2;
    c.critWounds = null;
    c.critInstances = null;
    c.critInstancesByGroup = null;
    render();
  };

  if (c.step === 1) {
    // Quantos modelos da unidade atacante disparam/lutam com esta arma
    // contra este alvo — sugere o liveCount do(s) grupo(s) donos da arma
    // (nunca a soma de toda a unidade combinada, ex: líder+tropa), mas o
    // jogador pode reduzir se souber de algo físico na mesa (fora de
    // alcance, sem linha de vista, etc.) que a app não pode saber sozinha.
    if (c.modelsAttacking === null) {
      const maxModels = maxModelsAttacking(attacker, weapon);
      wrap.appendChild(renderNumberStep({
        title: "Quantos modelos desta unidade vão " + (phaseKey === "fight" ? "lutar" : "disparar") + " com " + weapon.name + " contra este alvo?",
        hint: "Sugestão: todos os " + maxModels + " modelo(s) com esta arma na unidade. Reduz se souberes que alguns estão fora de alcance, sem linha de vista, ou não podem atacar por outra razão física — a app nunca decide isto sozinha.",
        threshold: null, stepKey: "modelsattacking", max: maxModels, countLabel: "Modelos a " + (phaseKey === "fight" ? "lutar" : "disparar"),
        initialValue: maxModels,
        roller: "attacker", rollerName: attackerRollerName, rollWhy: "Confirma quantos modelos desta unidade participam neste ataque.",
        onConfirm: n => { c.modelsAttacking = Math.max(0, n); render(); },
        confirmLabel: "Confirmar modelos →",
      }));
      return wrap;
    }

    if ((sabHitCandidate && c.saboteurHit === null) || (sabWoundCandidate && c.saboteurWound === null)) {
      const sc = el("div", { class: "card" });
      sc.appendChild(el("div", { class: "step-hint", text: "🧠 Psychological Saboteur (Neurolictor): a aura só vale para unidades Battle-shocked a 12\" do Neurolictor — a app não sabe distâncias.", style: "color:var(--gold);font-weight:600;font-size:13px;" }));
      const askOne = (question, key) => {
        sc.appendChild(el("h3", { text: question }));
        const sel = el("select");
        [["", "— escolher —"], ["yes", "Sim"], ["no", "Não"]].forEach(([v, t]) => sel.appendChild(el("option", { value: v, text: t })));
        sel.onchange = e => { c[key] = e.target.value === "" ? null : e.target.value === "yes"; render(); };
        sc.appendChild(sel);
      };
      if (sabHitCandidate && c.saboteurHit === null) askOne("Esta unidade (Battle-shocked) está a 12\" de um Neurolictor inimigo? (-1 ao acertar)", "saboteurHit");
      if (sabWoundCandidate && c.saboteurWound === null) askOne("A unidade alvo (Battle-shocked) está a 12\" de um Neurolictor amigo? (+1 ao ferir)", "saboteurWound");
      wrap.appendChild(sc);
      return wrap;
    }

    if (nodeLashWoundCandidate && c.nodeLashWound === null) {
      const nc = el("div", { class: "card" });
      nc.appendChild(renderRollerBadge("attacker", attackerRollerName, "Node Lash — confirma antes de rolar os hits."));
      nc.appendChild(el("div", { class: "step-hint", text: "🧠 Node Lash (Neurotyrant a liderar): +1 ao hit roll da unidade; se o alvo estiver Battle-shocked, +1 ao wound roll também.", style: "color:var(--gold);font-weight:600;font-size:13px;" }));
      nc.appendChild(el("h3", { text: "O alvo (" + target.label + ") está Battle-shocked?" }));
      const nsel = el("select");
      [["", "— escolher —"], ["yes", "Sim (+1 ao ferir)"], ["no", "Não"]].forEach(([v, t]) => nsel.appendChild(el("option", { value: v, text: t })));
      nsel.onchange = e => { c.nodeLashWound = e.target.value === "" ? null : e.target.value === "yes"; render(); };
      nc.appendChild(nsel);
      wrap.appendChild(nc);
      return wrap;
    }

    if (askHitDs && !isTorrent && c.askHitAnswer === null) {
      const ac = el("div", { class: "card" });
      ac.appendChild(renderRollerBadge("attacker", attackerRollerName, askHitDs.askHitBonus.name + " — confirma antes de rolar os hits."));
      ac.appendChild(el("div", { class: "step-hint", text: askHitDs.askHitBonus.name + ": +" + askHitDs.askHitBonus.value + " ao hit roll se a condição se cumprir.", style: "color:var(--gold);font-weight:600;font-size:13px;" }));
      ac.appendChild(el("h3", { text: askHitDs.askHitBonus.question }));
      const as = el("select");
      [["", "— escolher —"], ["yes", "Sim"], ["no", "Não"]].forEach(([v, t]) => as.appendChild(el("option", { value: v, text: t })));
      as.onchange = e => { if (e.target.value === "") return; const yes = e.target.value === "yes"; c.askHitAnswer = yes; render(); };
      ac.appendChild(as);
      wrap.appendChild(ac);
      return wrap;
    }

    if (synapseAnswer === null) {
      const ac = el("div", { class: "card" });
      ac.appendChild(renderRollerBadge("attacker", attackerRollerName, "Synapse — confirma antes de rolar os hits."));
      ac.appendChild(el("div", { class: "step-hint", text: "Synapse: a 6\" de um modelo SYNAPSE amigo, os ataques melee têm +1 Strength.", style: "color:var(--gold);font-weight:600;font-size:13px;" }));
      ac.appendChild(el("h3", { text: "Esta unidade está a 6\" ou menos de um modelo SYNAPSE amigo?" }));
      const as = el("select");
      [["", "— escolher —"], ["yes", "Sim"], ["no", "Não"]].forEach(([v, t]) => as.appendChild(el("option", { value: v, text: t })));
      as.onchange = e => { if (e.target.value === "") return; const yes = e.target.value === "yes"; (state.game.synapseNear || (state.game.synapseNear = {}))[synapseKey(attacker)] = yes; render(); };
      ac.appendChild(as);
      wrap.appendChild(ac);
      return wrap;
    }

    if (hailNeedsAsk) {
      const card = el("div", { class: "card" });
      card.appendChild(renderRollerBadge("attacker", attackerRollerName, "Hail of Bolts — ao selecionar a unidade para disparar."));
      card.appendChild(el("div", { class: "step-hint", text: "🎯 Hail of Bolts: escolhe até 1 unidade inimiga visível; os Bolt rifles contra ela têm +2 Attacks.", style: "color:var(--gold);font-weight:600;font-size:13px;" }));
      card.appendChild(el("h3", { text: "Esta unidade (" + target.label + ") é o alvo escolhido para o Hail of Bolts?" }));
      const sel = el("select");
      [["", "— escolher —"], ["yes", "Sim, é o alvo escolhido (+2 A)"], ["no", "Não"]].forEach(([v, t]) => sel.appendChild(el("option", { value: v, text: t })));
      sel.onchange = e => {
        if (e.target.value === "") return;
        const cur = (state.game.hailChoice || (state.game.hailChoice = {}))[hailInfo.key] || { chosen: null, declined: {} };
        if (e.target.value === "yes") cur.chosen = target.id; else cur.declined[target.id] = true;
        state.game.hailChoice[hailInfo.key] = cur;
        render();
      };
      card.appendChild(sel);
      wrap.appendChild(card);
      return wrap;
    }

    if (ammoRuntAvailable) {
      const card = el("div", { class: "card" });
      card.appendChild(renderRollerBadge("attacker", attackerRollerName, ammoRuntPending.name + " — 1x por batalha, ao selecionar a unidade para " + (phaseKey === "fight" ? "lutar." : "disparar.")));
      card.appendChild(el("div", { class: "step-hint", text: "🔫 " + ammoRuntPending.ability.text, style: "color:var(--gold);font-weight:600;font-size:13px;" }));
      card.appendChild(el("h3", { text: "Usar " + ammoRuntPending.name + " nesta ativação? (" + (ammoRuntPending.ability.effect === "finestHour" ? "+3 Attacks e DEVASTATING WOUNDS" : "+1 ao hit roll") + ", gasta o uso da batalha)" }));
      const sel = el("select");
      [["", "— escolher —"], ["yes", "Sim, usar"], ["no", "Não usar"]].forEach(([v, t]) => sel.appendChild(el("option", { value: v, text: t })));
      sel.onchange = e => {
        if (e.target.value === "") return;
        state.game.ammoRuntChoice[ammoRuntPending.actKey] = e.target.value;
        if (e.target.value === "yes") toggleOnceAbilityUsed(ammoRuntPending.key, ammoRuntPending.ability);
        render();
      };
      card.appendChild(sel);
      wrap.appendChild(card);
      return wrap;
    }

    if (needsAttacksRollStep && c.attacksRolled === null) {
      const bonusSentence = attacksBonus ? " Depois soma-se o bónus de +" + attacksBonus + " attacks (" + attacksBonusLabel(weapon, c, modelsAttacking) + ") antes de perguntar os hits." : "";
      wrap.appendChild(renderNumberStep({
        title: "Attacks desta arma (base " + weapon.A + (modelsAttacking > 1 ? " × " + modelsAttacking + " modelos" : "") + "): quanto rolaste?",
        hint: (modelsAttacking > 1 ? modelsAttacking + " modelos a disparar → rola " + modelsAttacking + " dados de " + weapon.A + " (um por modelo) e soma o total." : "Rola " + weapon.A + " para determinar quantos ataques esta arma faz.") + bonusSentence,
        threshold: null, stepKey: "attacksroll", max: attacksMax, countLabel: "Attacks rolados (base)",
        rollsDice: true, diceCount: modelsAttacking,
        roller: "attacker", rollerName: attackerRollerName, rollWhy: "Roll de Attacks — decide quantos ataques esta arma faz neste ataque.",
        onConfirm: n => { c.attacksRolled = n; render(); },
        confirmLabel: "Confirmar attacks →",
      }));
      return wrap;
    }

    // HEAVY: pergunta a condição física (não moveu mais de 3") antes do
    // passo de hits, com um aviso bem visível — a app nunca decide sozinha
    // se a unidade se moveu, só aplica o +1 ao acertar depois de confirmado.
    if (isHeavy && c.heavyStationary === null) {
      const card = el("div", { class: "card" });
      card.appendChild(renderRollerBadge("attacker", attackerRollerName, "Condição de HEAVY — confirma antes de rolar os hits."));
      card.appendChild(el("div", { class: "step-hint", text: "⚠️ " + weapon.name + " tem HEAVY: +1 para acertar se a unidade andou 3\" ou menos neste turno.", style: "color:var(--gold);font-weight:600;font-size:13px;" }));
      card.appendChild(el("h3", { text: "Esta unidade moveu-se mais de 3\" neste turno?" }));
      const sel = el("select");
      [["", "— escolher —"], ["yes", "Sim: sem bónus"], ["no", "Não: +1 para acertar"]].forEach(([v, t]) => {
        const o = el("option", { value: v, text: t });
        sel.appendChild(o);
      });
      sel.onchange = e => { c.heavyStationary = e.target.value === "" ? null : e.target.value === "no"; render(); };
      card.appendChild(sel);
      wrap.appendChild(card);
      return wrap;
    }

    // Lethal Hits condicional a ter carregado este turno (ex: Vanguard
    // Assault) — pergunta antes do passo de hits, já que muda o que os 6
    // não modificados vão fazer no passo seguinte.
    if ((chargeLethalHitsText || chargeBonusInfo || isLance || unitChargeAttacks) && c.chargedThisTurn === null) {
      const card = el("div", { class: "card" });
      card.appendChild(renderRollerBadge("attacker", attackerRollerName, "Condição de charge — confirma antes de rolar os hits."));
      card.appendChild(el("div", { class: "step-hint", text: "⚔️ " + [chargeLethalHitsText, chargeBonusInfo && chargeBonusInfo.text, isLance && "[LANCE]: +1 ao ferir se fez charge.", unitChargeAttacks && (unitChargeAttacks.name + ": +" + unitChargeAttacks.value + " Attack se fez charge.")].filter(Boolean).join(" · "), style: "color:var(--gold);font-weight:600;font-size:13px;" }));
      card.appendChild(el("h3", { text: "Esta unidade fez charge move este turno?" }));
      const sel = el("select");
      [["", "— escolher —"], ["yes", "Sim"], ["no", "Não"]].forEach(([v, t]) => {
        const o = el("option", { value: v, text: t });
        sel.appendChild(o);
      });
      sel.onchange = e => { c.chargedThisTurn = e.target.value === "" ? null : e.target.value === "yes"; render(); };
      card.appendChild(sel);
      wrap.appendChild(card);
      return wrap;
    }

    // Chegados aqui, se !attackIsFixed o Attacks já foi resolvido pelo passo
    // acima (c.attacksRolled nunca é null neste ponto).
    const effectiveAttacksMax = attackIsFixed
      ? (weapon.A * modelsAttacking) + attacksBonus
      : c.attacksRolled + attacksBonus;
    const attacksBonusSuffix = attacksBonus ? " · +" + attacksBonus + " attacks (" + attacksBonusLabel(weapon, c, modelsAttacking) + ")" : "";
    if (isTorrent && window.TORRENT_AUTO) { // acerta sempre: não há nada para perguntar
      c.hits = effectiveAttacksMax; c.step = 2;
      return renderAttackCycle(phaseKey);
    }
    if (isTorrent) {
      wrap.appendChild(renderNumberStep({
        title: "Quantos hits (TORRENT — acerta sempre)?",
        hint: "🎯 Arma TORRENT: acerta automaticamente, não há hit roll. Introduz quantos ataques rolaste." + attacksBonusSuffix,
        threshold: null, stepKey: "hits", max: effectiveAttacksMax, countLabel: "Hits",
        roller: "attacker", rollerName: attackerRollerName, rollWhy: "Roll de ataque (hit roll) — TORRENT acerta sempre, mas contas na mesma quantos ataques fizeste.",
        onConfirm: n => { c.hits = n; c.step = 2; render(); },
        confirmLabel: "Confirmar hits →",
      }));
    } else {
      wrap.appendChild(renderNumberStep({
        title: "Precisas de " + thresholdText(effHitThreshold) + " para acertar",
        bigNumber: thresholdText(effHitThreshold),
        // STEALTH no alvo (Von Ryan's Leapers, Neurolictor): 11ª edição dá-lhe
        // benefício de cobertura (-1 ao BS do atacante) mesmo sem terreno —
        // só lembrete (cobertura entra pelo ajuste manual), só tiro (BS).
        explainLine: (phaseKey === "shooting" && target.groups.some(g => { const d = findDatasheet(library, g.datasheetName); return d && d.stealth; })) ? "Alvo com STEALTH — tem benefício de cobertura (-1 ao BS do atacante), mesmo sem terreno" + (hasKeyword(weapon, "IGNORES COVER") ? " e mesmo contra [IGNORES COVER]." : ".") : null,
        bonusChips: (heavyBonus ? ["HEAVY: +1 ao acertar"] : []).concat(ammoRuntActive.map(r => r.name.toUpperCase() + (r.ability.effect === "finestHour" ? ": +3 A e DEVASTATING WOUNDS (1x por batalha)" : ": +" + r.ability.value + " ao acertar (1x por batalha)"))).concat(askHitValue ? [askHitDs.askHitBonus.name.toUpperCase() + ": +" + askHitValue + " ao acertar"] : []).concat(meleeHitBonusValue ? ["+" + meleeHitBonusValue + " ao acertar (melee, permanente)"] : []).concat(nodeLashHitValue ? ["NODE LASH: +" + nodeLashHitValue + " ao acertar"] : []).concat(damagedPenaltyValue ? ["DAMAGED: -" + damagedPenaltyValue + " ao acertar"] : []).concat(suppressedPenaltyValue ? ["SUPPRESSED (Indiscriminate Detonations): -1 ao acertar"] : []).concat(engagedPenaltyValue ? ["ENGAGED (MONSTER/VEHICLE, arma não [CLOSE-QUARTERS]): -1 ao acertar"] : []).concat(sabHitPenaltyValue ? ["PSYCHOLOGICAL SABOTEUR: -1 ao acertar"] : []).concat(hitRollModifiersRaw !== hitRollModifiersTotal ? ["LIMITE ±1: modificadores ao hit roll somam " + (hitRollModifiersRaw > 0 ? "+" : "") + hitRollModifiersRaw + " → aplicado " + (hitRollModifiersTotal > 0 ? "+" : "") + hitRollModifiersTotal] : []),
        hint: statLabel(hitStat) + ": " + toHitValue(weapon, phaseKey) + (c.bsAdjust ? " · ajuste ao " + hitStat + ": " + (c.bsAdjust > 0 ? "+" : "") + c.bsAdjust : "") + (c.hitAdjust ? " · ajuste manual ao hit roll: " + (c.hitAdjust > 0 ? "+" : "") + c.hitAdjust : "") + attacksBonusSuffix,
        // [PSYCHIC] pode ignorar todos os modificadores a BS/WS e ao hit roll
        // (incl. cobertura) — o aviso cobre os DOIS controlos manuais e só
        // aparece com algum deles ≠ 0; nunca bloqueia (a app não decide se
        // o ajuste devia ou não aplicar-se).
        warning: (hasKeyword(weapon, "PSYCHIC") && (c.bsAdjust !== 0 || c.hitAdjust !== 0)) ? "Arma PSYCHIC — podes ignorar os modificadores a BS/WS e ao hit roll, incluindo cobertura." : null,
        threshold: effHitThreshold > 6 ? 999 : effHitThreshold, stepKey: "hits", max: effectiveAttacksMax, countLabel: "Hits",
        rollsDice: true,
        initialValue: c.hits,
        adjusts: [
          { label: (phaseKey === "shooting" ? "BS (cobertura = −1, Plunging Fire = +1)" : "WS (stratagems, etc.)") + ", sem limite:", value: c.bsAdjust, onChange: v => { c.bsAdjust = Math.max(-5, Math.min(5, v)); render(); } },
          { label: "Hit roll (soma com os automáticos, limitada a ±1):", value: c.hitAdjust, onChange: v => { c.hitAdjust = Math.max(-5, Math.min(5, v)); render(); } },
        ],
        roller: "attacker", rollerName: attackerRollerName, rollWhy: "Roll de ataque (hit roll) — ver se acertas no alvo.",
        onConfirm: n => { c.hits = n; c.step = 2; render(); },
        confirmLabel: "Confirmar hits →",
      }));
    }
    return wrap;
  }

  if (c.step === 2) {
    if (c.snap && !isTorrent) { c.sustainedHits = sustainedX ? c.hits : null; c.lethalHitCrits = lethalHitsActive ? c.hits : null; } // cada acerto foi um 6
    if (sustainedX && c.sustainedHits === null) {
      wrap.appendChild(renderNumberStep({
        title: "Desses hits, quantos foram um 6 não modificado (Sustained Hits " + sustainedX + ")?",
        hint: "⚙️ " + weapon.name + " tem SUSTAINED HITS " + sustainedX + ": cada 6 não modificado no hit roll gera " + sustainedX + " hit(s) automático(s) adicional(is), sem rolar novamente.",
        threshold: 6, stepKey: "sustained", max: c.hits, countLabel: "Hits críticos (6 não modificado)",
        initialValue: c.sustainedHits,
        onBack: backToHits,
        roller: "attacker", rollerName: attackerRollerName, rollWhy: "A contar, dos hits que já rolaste, quantos foram um 6 não modificado.",
        onConfirm: n => { c.sustainedHits = n; render(); },
        confirmLabel: "Confirmar críticos →",
      }));
      return wrap;
    }
    const effectiveHits = c.hits + (sustainedX ? (c.sustainedHits || 0) * sustainedX : 0);

    // Lethal Hits (condicional a ter carregado este turno): os 6 não
    // modificados no hit roll ferem automaticamente, saltando o wound roll
    // só para esses — tal como o Devastating Wounds salta o save só para
    // os críticos de ferir.
    if (lethalHitsActive && c.lethalHitCrits === null) {
      if (effectiveHits === 0) {
        c.lethalHitCrits = 0;
      } else {
        wrap.appendChild(renderNumberStep({
          title: "Desses hits, quantos foram um 6 não modificado (Lethal Hits)?",
          hint: "⚔️ Lethal Hits ativo (" + (weaponLethalHits ? weapon.name + " tem [LETHAL HITS]" : (bustedLethal ? "Bust 'Em: alvo busted" : "esta unidade carregou este turno")) + "): cada 6 não modificado no hit roll fere automaticamente, sem wound roll para esses.",
          threshold: 6, stepKey: "lethalhits", max: effectiveHits, countLabel: "Hits críticos (6 não modificado)",
          initialValue: c.lethalHitCrits,
          onBack: backToHits,
          roller: "attacker", rollerName: attackerRollerName, rollWhy: "A contar, dos hits que já rolaste, quantos foram um 6 não modificado.",
          onConfirm: n => { c.lethalHitCrits = n; render(); },
          confirmLabel: "Confirmar críticos →",
        }));
        return wrap;
      }
    }
    const lethalCrits = lethalHitsActive ? (c.lethalHitCrits || 0) : 0;
    const hitsForWoundRoll = effectiveHits - lethalCrits;
    if (lethalHitsActive && hitsForWoundRoll <= 0) {
      c.wounds = lethalCrits;
      c.step = 3;
      return renderAttackCycle(phaseKey);
    }

    const antiSuffix = antiApplies ? " · ANTI-" + antiInfo.targetKeyword + " " + antiInfo.threshold + "+ aplicado (alvo tem a keyword " + antiInfo.targetKeyword + ")" : "";
    const woundBonusChips = [];
    if (isTorrent && window.TORRENT_AUTO) woundBonusChips.push("TORRENT: os " + c.hits + " ataques acertam todos, sem lançar dados" + (attacksBonus ? " (" + (c.hits - attacksBonus) + " da arma e +" + attacksBonus + " de " + attacksBonusLabel(weapon, c, modelsAttacking) + ")" : ""));
    if (sustainedX && c.sustainedHits) woundBonusChips.push("SUSTAINED HITS: +" + (c.sustainedHits * sustainedX) + " hits automáticos");
    if (antiApplies) woundBonusChips.push("ANTI-" + antiInfo.targetKeyword + " " + antiInfo.threshold + "+ aplicado");
    if (lethalCrits) woundBonusChips.push("LETHAL HITS: " + lethalCrits + " wound(s) automático(s)");
    if (sabWoundBonusValue) woundBonusChips.push("PSYCHOLOGICAL SABOTEUR: +1 ao ferir");
    if (meleeWoundBonusValue) woundBonusChips.push("+" + meleeWoundBonusValue + " ao ferir (melee, permanente)");
    if (strongerPenalty) woundBonusChips.push(strongerDs.woundPenaltyIfStronger.toUpperCase() + ": -1 a ferir (Strength maior que a Toughness), já contado");
    if (lanceValue) woundBonusChips.push("LANCE: +1 ao ferir (fez charge)");
    if (synapseAnswer === true) woundBonusChips.push("SYNAPSE: +1 Strength já incluído");
    if (rerollWoundsDs) woundBonusChips.push(rerollWoundsDs.rerollWoundsMeleeAtHalf.toUpperCase() + ": podes repetir os wound rolls falhados");
    if (phaseKey === "fight" && activeEffects(attacker).some(e => e.key === "warpath")) woundBonusChips.push("WARPATH: repete os wound rolls de 1");
    if (hasKeyword(weapon, "TWIN-LINKED")) woundBonusChips.push("TWIN-LINKED: podes repetir os wound rolls falhados");
    if (nodeLashWoundValue) woundBonusChips.push("NODE LASH: +" + nodeLashWoundValue + " ao ferir (alvo Battle-shocked)");
    if (woundModifiersRaw !== woundModifiersTotal) woundBonusChips.push("LIMITE ±1: modificadores somam " + (woundModifiersRaw > 0 ? "+" : "") + woundModifiersRaw + " → aplicado " + (woundModifiersTotal > 0 ? "+" : "") + woundModifiersTotal);
    // wound-roll anterior (sem a parte automática do Lethal Hits) — usado só
    // para pré-preencher se voltares aqui via "Corrigir passo anterior".
    const woundsRollPrefill = c.wounds != null ? Math.max(0, c.wounds - lethalCrits) : null;
    wrap.appendChild(renderNumberStep({
      title: "Precisas de " + thresholdText(effWoundThreshold) + " para ferir",
      bigNumber: thresholdText(effWoundThreshold),
      explainLine: woundExplainLine(weapon, targetT, effWoundThreshold, antiApplies, antiInfo),
      bonusChips: woundBonusChips,
      hint: statLabel("S") + " " + weapon.S + " vs " + statLabel("T") + " " + targetT + " (" + target.label + ")" + (c.woundAdjust ? " · ajuste manual aplicado: " + (c.woundAdjust > 0 ? "+" : "") + c.woundAdjust : ""),
      threshold: effWoundThreshold > 6 ? 999 : effWoundThreshold, stepKey: "wounds", max: hitsForWoundRoll, countLabel: "Wounds",
      rollsDice: true,
      initialValue: woundsRollPrefill,
      onBack: backToHits,
      // Wound roll nunca é modificado mais de -1/+1 no total (regra 11ª
      // edição) — ao contrário do Save (sem este limite), aqui é travado
      // mesmo, não só avisado.
      adjust: { label: "Ajuste manual (stratagems, abilities):", value: c.woundAdjust, onChange: v => { c.woundAdjust = Math.max(-1, Math.min(1, v)); render(); } },
      roller: "attacker", rollerName: attackerRollerName, rollWhy: "Roll de ferir (wound roll) — ver se o hit é forte o suficiente para ferir o alvo.",
      onConfirm: n => { c.wounds = n + lethalCrits; c.step = 3; render(); },
      confirmLabel: "Confirmar wounds →",
    }));
    return wrap;
  }

  if (c.step === 3) {
    if (target.groups.length > 1 && !c.allocOrder) {
      const card = el("div", { class: "card" });
      card.appendChild(el("h2", { text: "Ordem de alocação (grupos)" }));
      card.appendChild(el("div", { class: "step-hint", text: target.label + " tem mais que um grupo de alocação. Declara a ordem — não-characters já feridos primeiro; nenhum character antes de um não-character (as setas que dariam uma ordem inválida ficam desativadas)." }));
      card.appendChild(renderAllocOrderPicker(target.groups, order => { c.allocOrder = order; render(); }));
      wrap.appendChild(card);
      return wrap;
    }

    if (isDevWounds && c.critWounds === null) {
      if (c.wounds === 0) {
        c.critWounds = 0;
        c.critInstances = [];
        c.critInstancesByGroup = {};
      } else {
        const critLabel = critThreshold === 6 ? "um 6 não modificado" :
          ("≥" + critThreshold + " — threshold de ANTI-" + antiInfo.targetKeyword + " " + antiInfo.threshold + "+ (um 6 não modificado conta sempre também)");
        wrap.appendChild(renderNumberStep({
          title: "Desses wounds, quantos foram " + critLabel + "?",
          hint: "⚠️ " + weapon.name + " tem DEVASTATING WOUNDS: cada critical wound vira mortal wound automática (Damage " + weapon.D + "), sem save — mas continua a respeitar as Wounds (W) e o dano já acumulado no alvo, tal como qualquer outro dano.",
          threshold: critThreshold, stepKey: "critwounds", max: c.wounds, countLabel: "Wounds críticos",
          initialValue: c.critWounds,
          onBack: backToWounds,
          roller: "attacker", rollerName: attackerRollerName, rollWhy: "A contar, dos wounds que já rolaste, quantos foram um critical wound.",
          onConfirm: n => { c.critWounds = n; render(); },
          confirmLabel: "Confirmar críticos →",
        }));
        return wrap;
      }
    }
    // Resolve as instâncias de dano dos criticals (Devastating Wounds) — só
    // depois de saber quantos há (c.critWounds). Com Damage FIXO, o valor já
    // é um número e pode preencher-se direto. Com Damage VARIÁVEL (ex: D3),
    // cada critical wound rola o SEU PRÓPRIO dado — bug corrigido: antes
    // enchia o array com a string da notação ("D3") em vez de pedir o valor
    // rolado, e a comparação numérica em resolveGroupDamage falhava sempre
    // (nenhum modelo morria). Reaproveita o mesmo cartão já usado para saves
    // falhados com Damage variável (renderDamageInstancesCard/step 4.5) —
    // pergunta-se sempre, mesmo contra alvos W1, porque o valor exato conta
    // para o Feel No Pain e para o dano acumulado no modelo atual.
    if (isDevWounds && c.critWounds !== null && c.critInstances === null) {
      const n = c.critWounds;
      const finishCritInstances = instances => {
        c.critInstances = instances;
        c.critInstancesByGroup = splitInstancesByGroup(target, instances);
        if (c.wounds - n <= 0) {
          // Todos os wounds eram críticos — nada de dano normal a resolver,
          // mas os críticos ainda têm de passar pela cascata normal de
          // alocação para saber quanto sobra no modelo atual.
          allocateDamage(target, instances);
          c.manualDamage = 0;
          c.failedSaves = 0;
        }
      };
      if (n === 0 || dmgInfo.fixed) {
        finishCritInstances(Array(n).fill(dmgInfo.fixed ? dmgInfo.value : 0));
      } else {
        wrap.appendChild(renderDamageInstancesCard({
          onBack: () => { c.critWounds = null; render(); },
          rollerName: attackerRollerName,
          instanceLabel: "critical wound",
          weaponD: weapon.D,
          meltaBonus: 0,
          count: n,
          maxPerRoll: maxOfDiceNotation(weapon.D),
          confirmLabel: "Confirmar dano dos críticos →",
          onConfirm: values => { finishCritInstances(values); render(); },
        }));
        return wrap;
      }
    }
    if (isDevWounds && c.wounds - (c.critWounds || 0) <= 0) {
      // Bug A: com 0 wounds (ou só críticos já alocados) o ramo acima pode
      // nunca ter corrido allocateDamage — o passo 5 lê deadByGroup, por
      // isso garante-se sempre um resultado (com zeros) antes de saltar.
      if (!c.deadByGroup || !c.woundsLeftByGroup) {
        allocateDamage(target, c.critInstances || []);
        c.manualDamage = c.manualDamage != null ? c.manualDamage : 0;
        c.failedSaves = c.failedSaves != null ? c.failedSaves : 0;
      }
      c.step = 5;
      return renderAttackCycle(phaseKey);
    }

    const woundsForSave = c.wounds - (c.critWounds || 0);
    const distinctSaves = new Set(liveGroups.map(g => effSaveFor(g)));
    const needsPerGroup = distinctSaves.size > 1;

    if (!needsPerGroup) {
      const svText = saveThreshold > 6 ? "auto-falha" : (saveThreshold + "+");
      const hintParts = [statLabel("SV") + " " + defaultSaveGroup.stats.SV];
      if (defaultSaveGroup.stats.InvSV) hintParts.push(statLabel("InvSV") + " " + defaultSaveGroup.stats.InvSV + " (nunca modificado por AP)");
      hintParts.push("vs " + statLabel("AP") + " " + weapon.AP);
      const defaultInv = (() => { let iv = parseThreshold(defaultSaveGroup.stats.InvSV); if (invSvAura && (iv === null || invSvAura.value < iv)) iv = invSvAura.value; return iv; })();
      wrap.appendChild(renderNumberStep({
        title: "O adversário precisa de " + svText + " para salvar",
        bigNumber: svText,
        explainLine: saveExplainLine(parseThreshold(defaultSaveGroup.stats.SV), weapon.AP, defaultInv, c.saveAdjust),
        bonusChips: (isDevWounds && c.critWounds) ? ["DEVASTATING WOUNDS: " + c.critWounds + " wound(s) resolvido(s) sem save"] : [],
        hint: hintParts.join(" / "),
        threshold: saveThreshold > 6 ? 999 : saveThreshold, stepKey: "saves", max: woundsForSave, countLabel: "Saves falhados",
        rollsDice: true,
        initialValue: c.failedSaves,
        onBack: backToWounds,
        adjust: { label: "Ajuste manual (stratagems, abilities — a cobertura NÃO entra aqui, já está no BS):", value: c.saveAdjust, onChange: v => { c.saveAdjust = Math.max(-5, Math.min(5, v)); render(); } },
        invertThreshold: true,
        roller: "defender", rollerName: defenderRollerName, rollWhy: "Roll de salvaguarda (save roll) — tenta evitar o dano com a armadura ou InvSv.",
        onConfirm: n => {
          c.failedSaves = n;
          if (dmgInfo.fixed) {
            // Cada save falhado é uma instância de dano independente — o
            // excesso de UM save nunca passa para o modelo seguinte nem
            // para outro save (só o dano parcial no MESMO modelo persiste).
            // As instâncias de Devastating Wounds (sem save) resolvem-se
            // sempre primeiro, seguidas das instâncias dos saves normais.
            const instances = (c.critInstances || []).concat(Array(n).fill(dmgInfo.value + meltaBonus));
            allocateDamage(target, instances);
            c.manualDamage = null;
            c.step = 5;
          } else {
            c.step = 4.5;
          }
          render();
        },
        confirmLabel: "Confirmar saves falhados →",
      }));
      return wrap;
    }

    // --- Grupos com saves efetivos diferentes: resolve grupo a grupo -------
    if (!c.groupFlow) {
      c.groupFlow = "assign";
      c.groupCursor = 0;
      c.woundsPool = woundsForSave;
      c.groupResults = {};
    }
    const order = c.allocOrder.filter(key => {
      const g = target.groups.find(gr => gr.key === key);
      return g && g.liveCount > 0;
    });

    // Só finaliza por falta de wounds quando estamos mesmo a decidir a que
    // grupo atribuir os próximos (groupFlow "assign") — nunca a meio de um
    // "save"/"damage" já em curso, senão o grupo que recebeu exatamente os
    // últimos wounds da pool nunca chegava a rolar o save dele.
    if (c.groupCursor >= order.length || (c.woundsPool <= 0 && c.groupFlow === "assign")) {
      const deadByGroup = {};
      const woundsLeftByGroup = {};
      let totalDamage = 0;
      target.groups.forEach(g => {
        const key = g.key;
        const r = c.groupResults[key];
        const critInst = (c.critInstancesByGroup && c.critInstancesByGroup[key]) || [];
        if (r && r.dead != null) {
          // r.dead já inclui os crits deste grupo (calculado via
          // resolveGroupDamage no passo "save"/"damage" abaixo).
          deadByGroup[key] = r.dead;
          woundsLeftByGroup[key] = r.woundsLeftAfter != null ? r.woundsLeftAfter : g.stats.W;
        } else {
          // Grupo nunca chegou a "save"/"damage" (0 wounds atribuídos) —
          // só as instâncias de Devastating Wounds já repartidas para este
          // grupo contam aqui, se houver.
          const result = resolveGroupDamage(g, critInst, []);
          deadByGroup[key] = result.dead;
          woundsLeftByGroup[key] = result.woundsLeftAfter;
        }
        if (r) totalDamage += r.damage || 0;
      });
      c.deadByGroup = deadByGroup;
      c.woundsLeftByGroup = woundsLeftByGroup;
      c.manualDamage = totalDamage;
      const fnpByGroup = {};
      target.groups.forEach(g => {
        const r = c.groupResults[g.key];
        fnpByGroup[g.key] = (r && r.instancesAll) ? r.instancesAll.slice() : ((c.critInstancesByGroup && c.critInstancesByGroup[g.key]) || []).slice();
      });
      c.fnpBase = { mode: "perGroup", byGroup: fnpByGroup };
      c.step = 5;
      return renderAttackCycle(phaseKey);
    }

    const currentKey = order[c.groupCursor];
    const currentGroup = target.groups.find(g => g.key === currentKey);
    const isLastGroup = c.groupCursor === order.length - 1;
    const progressLabel = "Grupo " + (c.groupCursor + 1) + "/" + order.length + " da ordem de alocação — restam " + c.woundsPool + " wound(s) por atribuir";

    if (c.groupFlow === "next") {
      c.groupCursor += 1;
      c.groupFlow = "assign";
      return renderAttackCycle(phaseKey);
    }

    if (c.groupFlow === "assign") {
      if (isLastGroup) {
        c.groupResults[currentKey] = { assignedWounds: c.woundsPool };
        c.groupFlow = c.woundsPool > 0 ? "save" : "next";
        return renderAttackCycle(phaseKey);
      }
      const card = el("div", { class: "card" });
      card.appendChild(el("div", { class: "step-hint", text: progressLabel }));
      card.appendChild(el("h3", { text: "Quantos wounds atribuis a " + currentGroup.label + "?" }));
      let v = Math.min(c.woundsPool, currentGroup.liveCount);
      const inp = el("input", { type: "number" }); inp.value = v; inp.min = "0"; inp.max = String(c.woundsPool);
      inp.oninput = e => { v = Math.max(0, Math.min(c.woundsPool, parseInt(e.target.value) || 0)); };
      card.appendChild(inp);
      const btn = el("button", { class: "primary", text: "Confirmar wounds deste grupo →" });
      btn.style.cssText = "width:100%;margin-top:8px;";
      btn.onclick = () => {
        c.groupResults[currentKey] = { assignedWounds: v };
        c.woundsPool -= v;
        c.groupFlow = v > 0 ? "save" : "next";
        render();
      };
      card.appendChild(btn);
      wrap.appendChild(card);
      return wrap;
    }

    if (c.groupFlow === "save") {
      const gSave = effSaveFor(currentGroup);
      const svText = gSave > 6 ? "auto-falha" : (gSave + "+");
      const hintParts = [progressLabel, statLabel("SV") + " " + currentGroup.stats.SV];
      if (currentGroup.stats.InvSV) hintParts.push(statLabel("InvSV") + " " + currentGroup.stats.InvSV + " (nunca modificado por AP)");
      hintParts.push("vs " + statLabel("AP") + " " + weapon.AP);
      const currentInv = (() => { let iv = parseThreshold(currentGroup.stats.InvSV); if (invSvAura && (iv === null || invSvAura.value < iv)) iv = invSvAura.value; return iv; })();
      wrap.appendChild(renderNumberStep({
        title: currentGroup.label + " (" + c.groupResults[currentKey].assignedWounds + " wound(s)): precisa de " + svText + " para salvar",
        bigNumber: svText,
        explainLine: saveExplainLine(parseThreshold(currentGroup.stats.SV), weapon.AP, currentInv, c.saveAdjust),
        hint: hintParts.join(" / "),
        threshold: gSave > 6 ? 999 : gSave, stepKey: "save-" + currentKey,
        max: c.groupResults[currentKey].assignedWounds, countLabel: "Saves falhados",
        rollsDice: true,
        initialValue: c.groupResults[currentKey].failedSaves,
        onBack: () => {
          c.woundsPool += c.groupResults[currentKey].assignedWounds;
          c.groupFlow = "assign";
          render();
        },
        adjust: { label: "Ajuste manual (stratagems, abilities — a cobertura NÃO entra aqui, já está no BS):", value: c.saveAdjust, onChange: v => { c.saveAdjust = Math.max(-5, Math.min(5, v)); render(); } },
        invertThreshold: true,
        roller: "defender", rollerName: defenderRollerName, rollWhy: "Roll de salvaguarda (save roll) — tenta evitar o dano com a armadura ou InvSv.",
        onConfirm: n => {
          c.groupResults[currentKey].failedSaves = n;
          if (dmgInfo.fixed) {
            const instances = Array(n).fill(dmgInfo.value + meltaBonus);
            const critInstHere = (c.critInstancesByGroup && c.critInstancesByGroup[currentKey]) || [];
            const result = resolveGroupDamage(currentGroup, critInstHere, instances);
            c.groupResults[currentKey].instancesAll = critInstHere.concat(instances);
            c.groupResults[currentKey].damage = n * (dmgInfo.value + meltaBonus);
            c.groupResults[currentKey].dead = result.dead;
            c.groupResults[currentKey].woundsLeftAfter = result.woundsLeftAfter;
            c.groupFlow = "next";
          } else {
            c.groupFlow = "damage";
          }
          render();
        },
        confirmLabel: "Confirmar saves falhados deste grupo →",
      }));
      return wrap;
    }

    if (c.groupFlow === "damage") {
      const failedHere = c.groupResults[currentKey].failedSaves;
      const critInstHere = (c.critInstancesByGroup && c.critInstancesByGroup[currentKey]) || [];
      if (failedHere === 0) {
        // Nada a rolar — 0 saves falhados, 0 instâncias de dano normal.
        const result = resolveGroupDamage(currentGroup, critInstHere, []);
        c.groupResults[currentKey].instancesAll = critInstHere.slice();
        c.groupResults[currentKey].damage = 0;
        c.groupResults[currentKey].dead = result.dead;
        c.groupResults[currentKey].woundsLeftAfter = result.woundsLeftAfter;
        c.groupFlow = "next";
        return renderAttackCycle(phaseKey);
      }
      wrap.appendChild(renderDamageInstancesCard({
        onBack: () => { c.groupFlow = "save"; render(); },
        rollerName: attackerRollerName,
        progressLabel,
        groupLabel: currentGroup.label,
        weaponD: weapon.D,
        meltaBonus,
        count: failedHere,
        maxPerRoll: maxOfDiceNotation(weapon.D),
        confirmLabel: "Confirmar dano deste grupo →",
        onConfirm: instances => {
          const result = resolveGroupDamage(currentGroup, critInstHere, instances);
          c.groupResults[currentKey].instancesAll = critInstHere.concat(instances);
          c.groupResults[currentKey].damage = instances.reduce((a, b) => a + b, 0);
          c.groupResults[currentKey].dead = result.dead;
          c.groupResults[currentKey].woundsLeftAfter = result.woundsLeftAfter;
          c.groupFlow = "next";
          render();
        },
      }));
      return wrap;
    }

    return wrap;
  }

  if (c.step === 4.5) {
    if (c.failedSaves === 0) {
      c.manualDamage = 0;
      allocateDamage(target, (c.critInstances || []));
      c.step = 5;
      return renderAttackCycle(phaseKey);
    }
    wrap.appendChild(renderDamageInstancesCard({
      onBack: () => { c.step = 3; render(); },
      rollerName: attackerRollerName,
      weaponD: weapon.D,
      meltaBonus,
      count: c.failedSaves,
      maxPerRoll: maxOfDiceNotation(weapon.D),
      confirmLabel: "Confirmar dano total →",
      onConfirm: instances => {
        c.manualDamage = instances.reduce((a, b) => a + b, 0);
        // Devastating Wounds primeiro, saves normais a seguir.
        allocateDamage(target, (c.critInstances || []).concat(instances));
        c.step = 5;
        render();
      },
    }));
    return wrap;
  }

  if (c.step === 5) {
    // HAZARDOUS: resolve-se logo, antes de qualquer coisa que dependa do
    // alvo — é sempre a própria unidade atacante que sofre, nunca o alvo,
    // e não depende de hits/wounds/danos deste ataque. 1 hazard roll (1D6)
    // por arma HAZARDOUS usada, depois de resolvidos todos os ataques desta
    // arma — falha em 1-2 (c.modelsAttacking já sabido).
    if (hasKeyword(weapon, "HAZARDOUS") && c.hazardousFailCount === null) {
      const isAllMV = attacker.groups.every(g => datasheetHasUnitKeyword(g.datasheetName, "MONSTER") || datasheetHasUnitKeyword(g.datasheetName, "VEHICLE"));
      wrap.appendChild(renderNumberStep({
        title: "Hazardous — quantos resultados de 1-2 não modificados saíram?",
        hint: "☠️ " + weapon.name + " tem HAZARDOUS: depois de resolver todos os ataques desta arma, rola 1D6 por cada arma usada (" + modelsAttacking + " modelo(s) usaram-na) — falha em 1-2. Cada falha: " + (isAllMV ? "a unidade sofre 3 mortal wounds (todos os modelos são MONSTER/VEHICLE)." : "a unidade sofre 1 mortal wound.") + " Alocadas pela regra normal (não-character já ferido > não-character > character ferido > character) — nunca obrigatoriamente ao modelo que disparou, e nunca destrói um modelo diretamente.",
        threshold: 3, invertThreshold: true, stepKey: "hazardous", max: modelsAttacking, countLabel: "Resultados de 1-2",
        rollsDice: true,
        roller: "attacker", rollerName: attackerRollerName, rollWhy: "Hazard roll — depois de usar uma arma HAZARDOUS.",
        onConfirm: n => { c.hazardousFailCount = n; render(); },
        confirmLabel: "Confirmar Hazardous →",
      }));
      return wrap;
    }
    if (hasKeyword(weapon, "HAZARDOUS") && c.hazardousFailCount > 0 && !c.hazardousAsked) {
      const realAttacker = findRealUnit(attacker.id);
      if (realAttacker.groups.length > 1 && c.hazardousAllocOrder === null) {
        const card = el("div", { class: "card" });
        card.appendChild(el("h2", { text: "Hazardous — ordem de alocação das mortal wounds" }));
        card.appendChild(el("div", { class: "step-hint", text: attacker.label + " tem mais que um grupo. Declara a ordem — grupos não-character já feridos primeiro, characters sempre por último (06.02)." }));
        card.appendChild(renderAllocOrderPicker(realAttacker.groups, order => { c.hazardousAllocOrder = order; render(); }));
        wrap.appendChild(card);
        return wrap;
      }
      // Bug B: Feel No Pain também se aplica às mortal wounds do Hazardous (cada
      // sucesso evita 1 MW). Só quando o FNP da unidade é da unidade toda (um FNP
      // "só este modelo" não é aplicado aqui — a app não sabe a que modelo cai a MW
      // antes de as alocar).
      if (realAttacker && c.hazardousFnpDone === null) {
        const hazFnp = feelNoPainFor(realAttacker);
        let ok = !!hazFnp && !hazFnp.groupKeys;
        if (ok && hazFnp.condition) {
          if (hazFnp.condition.type === "weapon_keyword") ok = hasKeyword(weapon, hazFnp.condition.keyword);
          else if (hazFnp.condition.type === "ask") {
            if (c.hazardousFnpAnswered === null) {
              const hc = el("div", { class: "card" });
              hc.appendChild(renderRollerBadge("attacker", attackerRollerName, "Condição de Feel No Pain — confirma antes de rolar."));
              hc.appendChild(el("div", { class: "step-hint", text: "⚕️ " + hazFnp.label, style: "color:var(--gold);font-weight:600;font-size:13px;" }));
              hc.appendChild(el("h3", { text: hazFnp.condition.question }));
              const hsel = el("select");
              [["", "— escolher —"], ["yes", "Sim"], ["no", "Não"]].forEach(([v, t]) => hsel.appendChild(el("option", { value: v, text: t })));
              hsel.onchange = e => { c.hazardousFnpAnswered = e.target.value === "" ? null : e.target.value === "yes"; render(); };
              hc.appendChild(hsel);
              wrap.appendChild(hc);
              return wrap;
            }
            ok = c.hazardousFnpAnswered === true;
          }
        }
        const mwN = c.hazardousFailCount * (hazardousAllMV(realAttacker) ? 3 : 1);
        if (ok && mwN > 0) {
          wrap.appendChild(renderNumberStep({
            title: "Feel No Pain " + thresholdText(hazFnp.value) + " às mortal wounds do Hazardous — quantos passaram?",
            hint: "⚕️ " + hazFnp.label + ". Rola " + mwN + " dado(s), 1 por cada mortal wound do Hazardous — cada sucesso evita essa wound.",
            threshold: hazFnp.value > 6 ? 999 : hazFnp.value, stepKey: "hazfnp", max: mwN, countLabel: "Sucessos de Feel No Pain",
            rollsDice: true,
            roller: "attacker", rollerName: attackerRollerName, rollWhy: "Roll de Feel No Pain às mortal wounds do Hazardous (sofridas pela própria unidade).",
            onConfirm: n => { c.hazardousFnpSuccesses = n; c.hazardousFnpDone = true; render(); },
            confirmLabel: "Confirmar Feel No Pain →",
          }));
          return wrap;
        }
        c.hazardousFnpDone = true;
      }
      c.hazardousResult = realAttacker ? applyHazardousMortalWounds(realAttacker, c.hazardousAllocOrder, c.hazardousFailCount, c.hazardousFnpSuccesses || 0) : null;
      c.hazardousAsked = true;
    } else if (hasKeyword(weapon, "HAZARDOUS") && c.hazardousFailCount === 0 && !c.hazardousAsked) {
      c.hazardousAsked = true;
    }

    // HOLD STILL AND SAY AARGH (Painboy, 'Urty syringe): um critical wound
    // (6 não modificado no wound roll) contra um alvo que NÃO é VEHICLE
    // causa D6 mortal wounds extra, além do dano normal já resolvido. Só
    // pergunta se houve pelo menos 1 wound (sem isso não pode ter havido
    // crítico); a keyword do alvo já é conhecida, por isso a exclusão de
    // VEHICLE é decidida sozinha pela app, sem perguntar nada de físico.
    const critMwInfo = weapon.critMortalWounds;
    if (critMwInfo && c.critMwAsked === null) {
      const excluded = critMwInfo.excludeTargetKeyword && targetHasUnitKeyword(target, critMwInfo.excludeTargetKeyword);
      if (excluded || !(c.wounds > 0)) {
        c.critMwAsked = true;
      } else if (c.critMwCritCount === null) {
        wrap.appendChild(renderNumberStep({
          title: "Desses wounds, quantos foram um 6 não modificado (crítico)?",
          hint: "💉 " + weapon.name + " — Hold Still and Say Aargh: cada wound roll crítico contra um alvo que não é VEHICLE causa " + critMwInfo.dice + " mortal wounds extra.",
          threshold: 6, stepKey: "critmw", max: c.wounds, countLabel: "Wounds críticos (6 não modificado)",
          roller: "attacker", rollerName: attackerRollerName, rollWhy: "A contar, dos wounds que já rolaste, quantos foram um 6 não modificado.",
          onConfirm: n => { c.critMwCritCount = n; if (n === 0) c.critMwAsked = true; render(); },
          confirmLabel: "Confirmar críticos →",
        }));
        return wrap;
      } else if (c.critMwCritCount > 0 && c.critMwRoll === null) {
        const mwCard = el("div", { class: "card" });
        mwCard.appendChild(renderRollerBadge("attacker", attackerRollerName, "Hold Still and Say Aargh — rola " + critMwInfo.dice + " de mortal wounds extra."));
        mwCard.appendChild(el("div", { class: "step-hint", text: "💉 Crítico confirmado — rola " + critMwInfo.dice + " para as mortal wounds extra a aplicar ao alvo.", style: "color:var(--gold);font-weight:600;font-size:13px;" }));
        const inp = el("input", { type: "number" });
        inp.min = "0"; inp.max = "6"; inp.value = c.critMwRoll || 0;
        inp.oninput = e => { c.critMwRoll = Math.max(0, Math.min(6, parseInt(e.target.value) || 0)); };
        mwCard.appendChild(inp);
        const btn = el("button", { class: "primary", text: "Confirmar mortal wounds →" });
        btn.style.cssText = "width:100%;margin-top:8px;";
        btn.onclick = () => {
          const mw = c.critMwRoll || 0;
          if (mw > 0) {
            const realCritTarget = findRealUnit(target.id);
            if (realCritTarget) {
              const order = (c.allocOrder && c.allocOrder.length) ? c.allocOrder : realCritTarget.groups.map(g => g.key);
              let instancesArr = Array(mw).fill(1);
              const dead = {}; const woundsLeftByGroup = {};
              order.forEach(key => {
                const g = realCritTarget.groups.find(gr => gr.key === key);
                if (!g) return;
                const result = resolveGroupDamage(g, [], instancesArr);
                dead[key] = result.dead;
                woundsLeftByGroup[key] = result.woundsLeftAfter;
                instancesArr = instancesArr.slice(result.instancesConsumed);
              });
              applyDeaths(realCritTarget, dead, woundsLeftByGroup);
            }
          }
          c.critMwAsked = true;
          render();
        };
        mwCard.appendChild(btn);
        wrap.appendChild(mwCard);
        return wrap;
      } else {
        c.critMwAsked = true;
      }
    }

    // DEATH SCREAM (Screamer-Killer): depois de disparar e acertar, o alvo
    // testa Battleshock com -1 — independente de mortes/saves, por isso
    // resolve-se antes do Feel No Pain. Só pergunta se houve pelo menos 1
    // hit (a ability exige "unidade atingida"); sem hits, marca como já
    // perguntado e segue em frente sem mostrar nada.
    const deathScreamText = deathScreamAbility(attacker, phaseKey);
    if (deathScreamText && c.deathScreamAsked === null) {
      if (c.hits > 0) {
        const dsCard = el("div", { class: "card" });
        dsCard.appendChild(renderRollerBadge("defender", defenderRollerName, "Death Scream — atingido pelo Screamer-Killer, testa Battle-shock com -1."));
        dsCard.appendChild(el("div", { class: "step-hint", text: "☠️ " + deathScreamText, style: "color:var(--gold);font-weight:600;font-size:13px;" }));
        const realTarget = findRealUnit(target.id);
        dsCard.appendChild(renderBattleshockRoll(realTarget, {
          rollPenalty: -1,
          onConfirm: () => { c.deathScreamAsked = true; },
        }));
        wrap.appendChild(dsCard);
        return wrap;
      }
      c.deathScreamAsked = true;
    }

    // DISRUPTION BOMBARDMENT (Barbgaunts): sem teste — só marca o alvo como
    // "disrupted" (-2 Move/Advance/Charge até ao fim do próximo turno do
    // adversário) se houve ≥1 hit. Aplicado direto no estado real (a app
    // decide isto sozinha porque não é condicional a nada físico na mesa,
    // ao contrário de HEAVY/Lethal Hits/Synapse); o badge fica visível em
    // Setup/Estado do Jogo até ao fim do turno seguinte (clearExpiredDisruption).
    const disruptText = disruptionAbility(attacker, phaseKey);
    let disruptionJustApplied = false;
    if (disruptText && c.disruptionApplied === null) {
      // 11ª: só 1 unidade INFANTRY atingida, escolhida pelo atacante, por
      // ativação — só se pergunta se este alvo é INFANTRY, teve hits e ainda
      // não há uma unidade escolhida nesta ativação.
      const dKey = phaseInstanceKey() + "-" + attacker.id + "-disrupt";
      if (c.hits > 0 && targetHasUnitKeyword(target, "INFANTRY") && !state.game.disruptChosen[dKey]) {
        const dCard = el("div", { class: "card" });
        dCard.appendChild(renderRollerBadge("attacker", attackerRollerName, "Disruption Bombardment — escolhe a unidade INFANTRY atingida."));
        dCard.appendChild(el("div", { class: "step-hint", text: "🐌 " + disruptText, style: "color:var(--gold);font-weight:600;font-size:13px;" }));
        dCard.appendChild(el("h3", { text: "Escolhes " + target.label + " como a unidade afetada?" }));
        const dSel = el("select");
        [["", "— escolher —"], ["yes", "Sim (só 1 unidade INFANTRY por ativação)"], ["no", "Não"]].forEach(([v, t]) => dSel.appendChild(el("option", { value: v, text: t })));
        dSel.onchange = e => {
          if (e.target.value === "") return;
          if (e.target.value === "yes") {
            state.game.disruptChosen[dKey] = target.id;
            const realTarget = findRealUnit(target.id);
            if (realTarget) realTarget.disrupted = true;
            disruptionJustApplied = true;
          }
          c.disruptionApplied = true;
          render();
        };
        dCard.appendChild(dSel);
        wrap.appendChild(dCard);
        return wrap;
      }
      c.disruptionApplied = true;
    }

    // INDISCRIMINATE DETONATIONS (Wartrakk): sem teste — se houve ≥1 hit, o
    // alvo fica suprimido (-1 to hit) até ao próximo Command phase do dono
    // do Wartrakk. A app decide sozinha (hits e alvo são conhecidos).
    const attackerSuppresses = attacker.datasheetNames.some(n => { const d = findDatasheet(library, n); return d && d.suppressOnHit; });
    if (attackerSuppresses && c.hits > 0 && !c.suppressApplied) {
      const realT = findRealUnit(target.id);
      if (realT) realT.suppressedBy = attacker.owner === "A" ? "playerA" : "playerB";
      c.suppressApplied = true;
    }

    // FEEL NO PAIN: ability de UNIDADE (não de arma), detetada no campo
    // "abilities" da datasheet do alvo — sempre DEPOIS do save normal e das
    // mortal wounds de Devastating Wounds, nunca antes. Passo adicional, só
    // aparece se houver mortes já calculadas para cancelar.
    const fnp = feelNoPainFor(target);
    const fnpKeys = (fnp && fnp.groupKeys) ? fnp.groupKeys : target.groups.map(g => g.key);
    // Sem lista de instâncias (estado só com deadByGroup): cada morte conta como
    // uma instância do dano máximo do modelo (W).
    if (fnp && !c.fnpBase && c.deadByGroup) {
      const byGroup = {};
      target.groups.forEach(g => { byGroup[g.key] = Array((c.deadByGroup[g.key]) || 0).fill(g.stats.W); });
      c.fnpBase = { mode: "perGroup", byGroup };
    }
    const fnpElig = fnp ? fnpEligibleInstances(target, c, fnpKeys) : [];
    // fnp.condition: nem toda Feel No Pain é incondicional (bug corrigido —
    // antes aplicava-se sempre). "weapon_keyword": a app verifica sozinha se
    // a arma atacante tem essa keyword (ex: Librarian só vs PSYCHIC).
    // "ask": condição física que só o jogador sabe (ex: Ancient perto de
    // objetivo/centro) — pergunta uma vez antes de oferecer o roll.
    let fnpApplies = !!fnp;
    if (fnp && fnp.condition) {
      if (fnp.condition.type === "weapon_keyword") {
        fnpApplies = hasKeyword(weapon, fnp.condition.keyword);
      } else if (fnp.condition.type === "ask") {
        if (c.fnpConditionAnswered === null && fnpElig.length > 0) {
          const condCard = el("div", { class: "card" });
          condCard.appendChild(renderRollerBadge("defender", defenderRollerName, "Condição de Feel No Pain — confirma antes de rolar."));
          condCard.appendChild(el("div", { class: "step-hint", text: "⚕️ " + fnp.label, style: "color:var(--gold);font-weight:600;font-size:13px;" }));
          condCard.appendChild(el("h3", { text: fnp.condition.question }));
          const sel = el("select");
          [["", "— escolher —"], ["yes", "Sim"], ["no", "Não"]].forEach(([v, t]) => {
            sel.appendChild(el("option", { value: v, text: t }));
          });
          sel.onchange = e => { c.fnpConditionAnswered = e.target.value === "" ? null : e.target.value === "yes"; render(); };
          condCard.appendChild(sel);
          wrap.appendChild(condCard);
          return wrap;
        }
        fnpApplies = c.fnpConditionAnswered === true;
      }
    }
    if (fnp && fnpApplies && c.fnpSuccesses === null && fnpElig.length > 0) {
      const totalDice = fnpElig.reduce((a, e) => a + e.d, 0);
      const finishFnp = succ => {
        c.fnpSuccesses = Object.values(succ).reduce((a, b) => a + b, 0);
        applyFnpSuccesses(target, c, succ);
        render();
      };
      if (fnpElig.every(e => e.d === 1)) {
        wrap.appendChild(renderNumberStep({
          title: "Feel No Pain " + thresholdText(fnp.value) + " — quantos passaram?",
          hint: "⚕️ " + fnp.label + ". Rola " + totalDice + " dado(s) — 1 por cada wound que o modelo ia perder (" + fnpElig.length + " instância(s) de 1 de dano, saves falhados ou mortal wounds) — cada sucesso evita essa wound.",
          threshold: fnp.value > 6 ? 999 : fnp.value, stepKey: "fnp", max: totalDice, countLabel: "Sucessos de Feel No Pain",
          rollsDice: true,
          roller: "defender", rollerName: defenderRollerName, rollWhy: "Roll de Feel No Pain — cada sucesso evita a perda de 1 wound.",
          onConfirm: n => {
            const succ = {};
            fnpElig.slice(0, n).forEach(e => { succ[e.idx] = 1; });
            finishFnp(succ);
          },
          confirmLabel: "Confirmar Feel No Pain →",
        }));
      } else {
        const card = el("div", { class: "card" });
        card.appendChild(renderRollerBadge("defender", defenderRollerName, "Roll de Feel No Pain — por instância de dano."));
        card.appendChild(el("h3", { text: "Feel No Pain " + thresholdText(fnp.value) + " — sucessos por instância de dano" }));
        card.appendChild(el("div", { class: "step-hint", text: "⚕️ " + fnp.label + ". Cada instância de dano d: rola d dados; cada sucesso evita 1 wound (dano efetivo = d − sucessos). Total de dados: " + totalDice + ". Só se mostram as instâncias alocadas a grupos com FNP." }));
        const inputs = [];
        fnpElig.forEach((e, k) => {
          const row = el("div", { class: "row", style: "align-items:center;gap:8px;margin:4px 0;" });
          const g = target.groups.find(gr => gr.key === e.key);
          row.appendChild(el("span", { text: "Instância " + (k + 1) + " (" + (g ? g.label : e.key) + "): dano " + e.d + " → sucessos (0–" + e.d + ")", style: "font-size:12px;flex:1;" }));
          const inp = el("input", { type: "number" });
          inp.min = "0"; inp.max = String(e.d); inp.value = "0"; inp.style.width = "56px";
          inputs.push({ e, inp });
          row.appendChild(inp);
          card.appendChild(row);
        });
        const okBtn = el("button", { class: "primary", text: "Confirmar Feel No Pain →" });
        okBtn.style.cssText = "width:100%;margin-top:8px;";
        okBtn.onclick = () => {
          const succ = {};
          inputs.forEach(({ e, inp }) => { succ[e.idx] = Math.max(0, Math.min(e.d, parseInt(inp.value, 10) || 0)); });
          finishFnp(succ);
        };
        card.appendChild(okBtn);
        wrap.appendChild(card);
      }
      return wrap;
    }

    // (Bug C, Pedido Mestre 28/09/2026: o Deadly Demise passa a ser verificado
    // DEPOIS do Feel No Pain — se o FNP salva o último modelo, a unidade não
    // morre e não há Deadly Demise.)
    // DEADLY DEMISE X (Screamer-Killer, Psychophage): dispara quando a
    // unidade morre POR COMPLETO nesta resolução — pergunta o roll 1D6 uma
    // vez; a app não sabe quem está a 6", só regista o resultado e lembra o
    // jogador de aplicar o dano manualmente se disparar (num 6).
    const deadlyDemiseX = (() => {
      // Dispara quando o MODELO com a ability morre (ex: Weirdboy dentro de uma
      // unidade de Boyz), não só quando a unidade toda desaparece.
      for (const g of target.groups) {
        const ds = findDatasheet(library, g.datasheetName);
        const dead = (c.deadByGroup && c.deadByGroup[g.key]) || 0;
        if (ds && ds.deadlyDemise && dead > 0 && g.liveCount - dead <= 0) return ds.deadlyDemise;
      }
      return null;
    })();
    if (deadlyDemiseX && c.deadlyDemiseAsked === null) {
      const ddCard = el("div", { class: "card" });
      ddCard.appendChild(renderRollerBadge("defender", defenderRollerName, "Deadly Demise " + deadlyDemiseX + " — o modelo foi destruído."));
      ddCard.appendChild(el("div", { class: "step-hint", text: "☠️ Ao morrer, rola 1D6 — num 6, TODAS as unidades a 6\" (de qualquer jogador) sofrem " + deadlyDemiseX + " mortal wound(s) cada. A app não sabe quem está a 6\" — se disparar, aplica o dano manualmente (aba Estado do Jogo).", style: "color:var(--gold);font-weight:600;font-size:13px;" }));
      const inp = el("input", { type: "number" });
      inp.min = "1"; inp.max = "6"; inp.value = c.deadlyDemiseRoll || 1;
      inp.oninput = e => { c.deadlyDemiseRoll = Math.max(1, Math.min(6, parseInt(e.target.value) || 1)); };
      ddCard.appendChild(inp);
      const btn = el("button", { class: "primary", text: "Confirmar resultado →" });
      btn.style.cssText = "width:100%;margin-top:8px;";
      btn.onclick = () => {
        c.deadlyDemiseAsked = true;
        c.deadlyDemiseTriggered = (c.deadlyDemiseRoll || 0) === 6;
        render();
      };
      ddCard.appendChild(btn);
      wrap.appendChild(ddCard);
      return wrap;
    }

    // SYMBIOTIC TARGETING (Exocrine): depois de disparar e acertar, a unidade
    // atingida fica marcada até ao fim da fase — a app já sabe alvo e hits,
    // por isso regista sozinha (mesmo padrão do Disruption Bombardment).
    const attackerHasSymb = attacker.datasheetNames.some(n => { const d = findDatasheet(library, n); return d && d.symbioticTargeting; });
    if (attackerHasSymb && phaseKey === "shooting" && c.hits > 0 && !c.symbioticApplied) {
      state.game.symbioticTarget = { key: phaseInstanceKey(), targetId: target.id };
      c.symbioticApplied = true;
    }

    // GRISLY SPECTACLE (Haruspex): depois de lutar, se este ataque destruiu
    // a unidade alvo, cada unidade inimiga a 6" testa Battle-shock. A app
    // sabe que a unidade morreu, mas não distâncias — o jogador escolhe
    // quais estão a 6". Só uma vez por ativação (chave por unidade+fase).
    const attackerHasGrisly = attacker.datasheetNames.some(n => { const d = findDatasheet(library, n); return d && d.grislySpectacle; });
    const grislyKey = phaseInstanceKey() + "-" + attacker.id;
    const targetWiped = target.groups.reduce((sum, g) => sum + Math.max(0, g.liveCount - ((c.deadByGroup && c.deadByGroup[g.key]) || 0)), 0) === 0;
    if (attackerHasGrisly && phaseKey === "fight" && targetWiped && !c.grislyAsked && !state.game.grislyDone[grislyKey]) {
      const gCard = el("div", { class: "card" });
      gCard.appendChild(renderRollerBadge("defender", "Unidades inimigas a 6\" de " + attacker.label, "Grisly Spectacle — unidade destruída, Battle-shock a quem estiver a 6\"."));
      gCard.appendChild(el("div", { class: "step-hint", text: "☠️ Grisly Spectacle: " + target.label + " foi destruída. Cada unidade inimiga a 6\" do Haruspex testa Battle-shock. Marca as que estão a 6\" (a app não sabe distâncias).", style: "color:var(--gold);font-weight:600;font-size:13px;" }));
      const candidates = allInstances().filter(u => u.owner !== attacker.owner && String(u.id) !== String(target.id) && totalLive(u) > 0);
      if (c.grislySelected === null) {
        const picks = {};
        candidates.forEach(u => {
          const lab = el("label", { style: "display:flex;align-items:center;gap:6px;margin:4px 0;font-size:12px;" });
          const cb = el("input", { type: "checkbox" });
          cb.onchange = () => { picks[u.id] = cb.checked; };
          lab.appendChild(cb);
          lab.appendChild(document.createTextNode(u.ownerName + ": " + unitLiveLabel(u)));
          gCard.appendChild(lab);
        });
        if (candidates.length === 0) gCard.appendChild(el("div", { class: "step-hint", text: "Não há outras unidades inimigas em jogo." }));
        const okBtn = el("button", { class: "primary", text: "Confirmar unidades a 6\" →" });
        okBtn.style.cssText = "width:100%;margin-top:8px;";
        okBtn.onclick = () => {
          c.grislySelected = Object.keys(picks).filter(id => picks[id]);
          state.game.grislyDone[grislyKey] = true;
          if (c.grislySelected.length === 0) c.grislyAsked = true;
          render();
        };
        gCard.appendChild(okBtn);
      } else {
        c.grislySelected.forEach(id => {
          const ru = findRealUnit(id);
          if (ru) gCard.appendChild(renderBattleshockRoll(ru, { rollKeySuffix: "-grisly" }));
        });
        const doneBtn = el("button", { class: "primary", text: "Concluir Grisly Spectacle →" });
        doneBtn.style.cssText = "width:100%;margin-top:8px;";
        doneBtn.onclick = () => { c.grislyAsked = true; render(); };
        gCard.appendChild(doneBtn);
      }
      wrap.appendChild(gCard);
      return wrap;
    }

    // FEEDER TENDRILS (Neurolictor): matar um modelo CHARACTER inimigo dá 1CP.
    // A app sabe que grupos perderam modelos e se a datasheet deles é
    // CHARACTER — só falta o jogador registar o CP (uma vez por ataque).
    const attackerHasFeeder = attacker.datasheetNames.some(n => { const d = findDatasheet(library, n); return d && d.feederTendrils; });
    const killedCharacter = target.groups.some(g => ((c.deadByGroup && c.deadByGroup[g.key]) || 0) > 0 && datasheetHasUnitKeyword(g.datasheetName, "CHARACTER"));
    if (attackerHasFeeder && killedCharacter) {
      const fCard = el("div", { class: "card" });
      fCard.appendChild(el("div", { class: "step-hint", text: "🩸 Feeder Tendrils: um modelo CHARACTER inimigo foi destruído — ganhas 1CP.", style: "color:var(--gold);font-weight:600;font-size:13px;" }));
      const fBtn = el("button", { class: "primary", text: c.feederApplied ? "+1CP registado ✓" : "Registar +1CP" });
      fBtn.disabled = !!c.feederApplied;
      fBtn.onclick = () => { state.setup[attacker.owner === "A" ? "playerA" : "playerB"].cp += 1; c.feederApplied = true; render(); };
      fCard.appendChild(fBtn);
      wrap.appendChild(fCard);
    }

    // WINGED SWARM (Gargoyles): depois de disparar, se não terminou engaged,
    // pode mover até 6" — mas não pode declarar charge nesse turno. Opcional:
    // a app só regista a decisão e mostra o aviso na Charge phase.
    // Land Speeder: Purgation Run é o mesmo, com D6" (campo wingedSwarm {name, distance}).
    const wingedDs = attacker.datasheetNames.map(n => findDatasheet(library, n)).find(d => d && d.wingedSwarm);
    const attackerHasWinged = !!wingedDs;
    const wingedName = (wingedDs && wingedDs.wingedSwarm.name) || "Winged Swarm";
    const wingedDist = (wingedDs && wingedDs.wingedSwarm.distance) || "6\"";
    if (attackerHasWinged && phaseKey === "shooting" && !engagedEnemyOf(attacker)) {
      const wCard = el("div", { class: "card" });
      const realW = findRealUnit(attacker.id);
      const wKey = state.game.round + "-" + state.game.activePlayerKey;
      const used = realW && realW.noChargeKey === wKey;
      wCard.appendChild(el("div", { class: "step-hint", text: "🦇 " + wingedName + ": depois de disparar, se a unidade não está em Engagement Range de nenhuma unidade inimiga, pode fazer um Normal move de até " + wingedDist + ". Se o fizer, não pode declarar charge neste turno.", style: "color:var(--gold);font-weight:600;font-size:13px;" }));
      const wBtn = el("button", { text: used ? wingedName + " usado ✓ (não pode carregar)" : "Vou mover " + wingedDist + " (" + wingedName + ")" });
      wBtn.disabled = !!used;
      wBtn.onclick = () => { if (realW) realW.noChargeKey = wKey; render(); };
      wCard.appendChild(wBtn);
      wrap.appendChild(wCard);
    }

    const card = el("div", { class: "card" });
    card.appendChild(el("h2", { text: "Resultado" }));
    const critCount = c.critWounds || 0;
    const critDamageDisplay = dmgInfo.fixed ? critCount * dmgInfo.value : null;
    const normalDamage = c.manualDamage !== null ? c.manualDamage : (dmgInfo.fixed ? (c.failedSaves || 0) * (dmgInfo.value + meltaBonus) : 0);
    const totalDead = Object.values(c.deadByGroup || {}).reduce((a, b) => a + b, 0);
    if (critCount > 0) {
      card.appendChild(el("div", { class: "step-hint", text: "⚠️ Devastating Wounds: " + critCount + " critical wound(s) → " + critCount + "x mortal wound(s) de Damage " + weapon.D + " cada, sem save (respeitando W do alvo, tal como qualquer outro dano)." }));
    }
    if (fnp && c.fnpSuccesses) {
      // Bug B: o FNP evita wounds (dano), não mortes — o resumo fala em wounds.
      card.appendChild(el("div", { class: "step-hint", text: "⚕️ Feel No Pain " + thresholdText(fnp.value) + ": " + c.fnpSuccesses + " sucesso(s) evitaram " + c.fnpSuccesses + " wound(s) perdida(s)." }));
    }
    if (disruptionJustApplied) {
      card.appendChild(el("div", { class: "step-hint", text: "🐌 " + disruptText, style: "color:var(--gold);font-weight:600;" }));
    }
    if (deadlyDemiseX && c.deadlyDemiseAsked && c.deadlyDemiseRoll) {
      card.appendChild(el("div", { text: c.deadlyDemiseTriggered
        ? "☠️ Deadly Demise " + deadlyDemiseX + ": rolaste " + c.deadlyDemiseRoll + " — DISPAROU! Aplica " + deadlyDemiseX + " mortal wound(s) a cada unidade a 6\" (de qualquer jogador) manualmente."
        : "☠️ Deadly Demise " + deadlyDemiseX + ": rolaste " + c.deadlyDemiseRoll + " — sem efeito.",
        style: "color:var(--gold);font-weight:600;" }));
    }
    if (c.hazardousAsked && c.hazardousResult && c.hazardousResult.mwTotal > 0) {
      const hr = c.hazardousResult;
      const totalDeadHazard = Object.values(hr.deadByGroup).reduce((a, b) => a + b, 0);
      card.appendChild(el("div", {
        text: "☠️ Hazardous: " + hr.mwTotal + " mortal wound(s) no total (" + hr.mwPerFail + " por falha" + (hr.mwRolled !== hr.mwTotal ? "; " + (hr.mwRolled - hr.mwTotal) + " evitada(s) por Feel No Pain" : "") + ") — " + totalDeadHazard + " modelo(s) de " + attacker.label + " destruído(s).",
        style: "color:var(--gold);font-weight:600;",
      }));
    } else if (c.hazardousAsked) {
      card.appendChild(el("div", { text: "☠️ Hazardous: sem resultados de 1-2 — sem efeito.", style: "color:var(--text-sec);" }));
    }
    const totalText = c.fnpEffectiveDamage != null ? (c.fnpEffectiveDamage + " dano total (depois do Feel No Pain)")
      : (critDamageDisplay !== null ? ((critDamageDisplay + normalDamage) + " dano total") : "dano total variável");
    const res = el("div", { class: "result final", text: totalText + " → " + totalDead + " modelo(s) morto(s)" });
    card.appendChild(res);
    // Wounds parciais que ficam no modelo atual — só relevante para grupos
    // com W>1 que sobreviveram (Land Speeder, monsters, etc.); persiste
    // para o próximo ataque, por isso mostra-se já aqui, não só depois na
    // tab "Estado do Jogo".
    target.groups.forEach(g => {
      const survivingLive = g.liveCount - ((c.deadByGroup && c.deadByGroup[g.key]) || 0);
      const wLeft = c.woundsLeftByGroup && c.woundsLeftByGroup[g.key];
      if (survivingLive > 0 && g.stats.W > 1 && wLeft != null) {
        card.appendChild(el("div", { class: "step-hint", text: g.label + ": fica com " + wLeft + "/" + g.stats.W + " wounds no modelo atual." }));
      }
    });
    if (target.groups.length > 1) {
      const table = el("table");
      const tbody = el("tbody");
      target.groups.forEach(g => {
        const tr = el("tr");
        tr.appendChild(el("td", { text: g.label }));
        const td2 = el("td", { text: ((c.deadByGroup && c.deadByGroup[g.key]) || 0) + " morto(s) (de " + g.liveCount + " vivos)" });
        td2.style.textAlign = "right";
        tr.appendChild(td2);
        tbody.appendChild(tr);
      });
      table.appendChild(tbody);
      card.appendChild(table);
    }
    // Duas ações distintas e não-equivalentes: uma unidade real costuma
    // disparar/lutar com várias armas diferentes na mesma ativação (Land
    // Speeder: 3 armas; Big Mek Dakkarig: 2), normalmente contra alvos
    // diferentes — por isso "continuar com esta unidade" NUNCA pode
    // acontecer automaticamente a seguir a um só ataque resolvido.
    // Numa Attached Unit (Captain/Ancient + esquadrão) é fácil clicar
    // "terminar" sem querer antes de resolver a arma de outro modelo — a
    // checklist abaixo (calculada ANTES de marcar a arma atual como usada,
    // por isso ainda mostra o estado real ao momento da decisão) torna
    // óbvio o que falta.
    const checklistBeforeEnd = unitWeaponChecklistText(attacker, phaseKey);
    if (checklistBeforeEnd) {
      card.appendChild(el("div", { class: "step-hint", text: "⚠️ " + checklistBeforeEnd + " — esta arma (" + weapon.name + ") ainda não está marcada como resolvida.", style: "color:var(--gold);font-weight:600;margin-top:10px;" }));
    }
    const endUnitBtn = el("button", { class: "primary", text: "Confirmar e terminar esta unidade nesta fase" });
    endUnitBtn.style.width = "100%";
    endUnitBtn.onclick = () => {
      logAttack(attacker, weapon, target, totalDead, { unitMarkedActed: true });
      applyDeaths(target, c.deadByGroup, c.woundsLeftByGroup);
      markWeaponUsed(attacker.id, weapon);
      markUnitActedThisPhase(attacker.id);
      state.cycle = emptyCycle();
      render();
    };
    card.appendChild(endUnitBtn);
    const anotherBtn = el("button", { text: "Confirmar e resolver outro ataque com esta unidade" });
    anotherBtn.style.cssText = "width:100%;margin-top:8px;";
    anotherBtn.onclick = () => {
      logAttack(attacker, weapon, target, totalDead);
      applyDeaths(target, c.deadByGroup, c.woundsLeftByGroup);
      markWeaponUsed(attacker.id, weapon);
      const keepAttackerId = attacker.id;
      state.cycle = emptyCycle();
      state.cycle.attackerId = String(keepAttackerId);
      render();
    };
    card.appendChild(anotherBtn);
    wrap.appendChild(card);
    return wrap;
  }

  return wrap;
}

// Consome primeiro os critKills (Devastating Wounds — cada um mata 1
// modelo de vez, sem save, seja qual for o Damage da arma) e DEPOIS
// damageInstances: um array com o dano de CADA save falhado em separado
// (não um total já somado) — cada instância é um ataque independente, o
// excesso de UMA nunca passa para a seguinte nem para o próximo modelo;
// só o dano parcial que sobra no MESMO modelo, entre instâncias
// consecutivas, é que persiste (g.woundsRemainingOnCurrent, entre
// ataques diferentes também). Sem mutar o grupo, só devolve o resultado
// — usado tanto para pré-visualizar no ecrã de Resultado como para
// aplicar de vez a seguir. Também devolve quantas instâncias sobraram
// por consumir (para o resto passar ao próximo grupo na ordem de
// alocação, se as deste grupo se esgotarem primeiro).
// critInstances: instâncias de Devastating Wounds (1 por critical wound,
// cada uma com valor = weapon.D) — sem save, mas processadas pelo MESMO
// mecanismo de instâncias que os saves falhados normais, respeitando W do
// alvo e o dano já acumulado no modelo atual (nunca "1 crit = 1 modelo
// morto"). Resolvem-se sempre antes das damageInstances (saves normais).
function resolveGroupDamage(g, critInstances, damageInstances) {
  const w = g.stats.W;
  let live = g.liveCount;
  let woundsLeft = (g.woundsRemainingOnCurrent != null) ? g.woundsRemainingOnCurrent : w;
  let dead = 0;
  const instances = (critInstances || []).concat(damageInstances || []);
  let consumed = 0;
  for (let i = 0; i < instances.length; i++) {
    if (live <= 0) break;
    const dmg = instances[i];
    if (dmg >= woundsLeft) { live--; dead++; woundsLeft = w; }
    else { woundsLeft -= dmg; }
    consumed++;
  }
  return { dead, liveAfter: live, woundsLeftAfter: live > 0 ? woundsLeft : w, instancesConsumed: consumed };
}

// ---- Bug B: Feel No Pain por wound (não por morte) ---------------------------
// Cada vez que um modelo perderia uma wound, rola-se 1D6; num X+ essa wound não
// se perde. Aplica-se por instância de dano (saves falhados, Devastating Wounds
// e outras mortal wounds): dano efetivo = d - sucessos nessa instância, antes de
// resolveGroupDamage. UX híbrida: se todas as instâncias elegíveis têm d=1, um
// único "rola N dados, quantos passaram?"; se alguma tem d>1, um campo por
// instância. Só se mostram as instâncias alocadas a grupos com FNP.
function assignInstancesToGroups(target, instances) {
  const c = state.cycle;
  const order = (c.allocOrder && c.allocOrder.length) ? c.allocOrder : target.groups.map(g => g.key);
  let rem = instances.slice();
  const keys = [];
  order.forEach(key => {
    const g = target.groups.find(gr => gr.key === key);
    if (!g) return;
    const r = resolveGroupDamage(g, [], rem);
    for (let k = 0; k < r.instancesConsumed; k++) keys.push(key);
    rem = rem.slice(r.instancesConsumed);
  });
  return keys;
}
// Devolve [{idx, d, key}] das instâncias (d>0) alocadas a grupos elegíveis.
function fnpEligibleInstances(target, c, fnpKeys) {
  const base = c.fnpBase;
  if (!base) return [];
  const out = [];
  if (base.mode === "flat") {
    const keys = assignInstancesToGroups(target, base.instances);
    base.instances.forEach((d, idx) => { if (d > 0 && keys[idx] && fnpKeys.includes(keys[idx])) out.push({ idx, d, key: keys[idx] }); });
  } else {
    let idx = 0;
    const order = (c.allocOrder && c.allocOrder.length) ? c.allocOrder : target.groups.map(g => g.key);
    order.forEach(key => (base.byGroup[key] || []).forEach(d => { if (d > 0 && fnpKeys.includes(key)) out.push({ idx, d, key }); idx++; }));
  }
  return out;
}
// succ: {idx: sucessos}. Recalcula deadByGroup/woundsLeftByGroup com o dano reduzido.
function applyFnpSuccesses(target, c, succ) {
  const base = c.fnpBase;
  if (base.mode === "flat") {
    const reduced = base.instances.map((d, i) => Math.max(0, d - (succ[i] || 0))).filter(d => d > 0);
    c.fnpEffectiveDamage = reduced.reduce((a, b) => a + b, 0);
    allocateDamage(target, reduced, { keepFnpBase: true });
  } else {
    const order = (c.allocOrder && c.allocOrder.length) ? c.allocOrder : target.groups.map(g => g.key);
    const dead = {}, left = {};
    let idx = 0, effTotal = 0;
    order.forEach(key => {
      const g = target.groups.find(gr => gr.key === key);
      const list = (base.byGroup[key] || []).map(d => Math.max(0, d - (succ[idx++] || 0))).filter(d => d > 0);
      effTotal += list.reduce((a, b) => a + b, 0);
      if (!g) return;
      const r = resolveGroupDamage(g, [], list);
      dead[key] = r.dead; left[key] = r.woundsLeftAfter;
    });
    c.deadByGroup = dead; c.woundsLeftByGroup = left;
    c.fnpEffectiveDamage = effTotal;
  }
}
// damageInstances: array com o dano de cada instância independente (saves
// falhados normais, e/ou instâncias de Devastating Wounds já concatenadas
// pelo chamador — ver resolveGroupDamage). Instâncias que "sobrem" de um
// grupo (porque ele ficou sem modelos vivos) passam para o grupo seguinte
// na ordem de alocação.
function allocateDamage(target, damageInstances, opts) {
  const c = state.cycle;
  const order = (c.allocOrder && c.allocOrder.length) ? c.allocOrder : target.groups.map(g => g.key);
  let instances = damageInstances || [];
  const dead = {};
  const woundsLeftByGroup = {};
  // Bug B: guarda a lista base (antes de qualquer Feel No Pain) para o passo de
  // FNP poder reduzir o dano por instância e voltar a alocar.
  if (!opts || !opts.keepFnpBase) c.fnpBase = { mode: "flat", instances: (damageInstances || []).slice() };
  order.forEach(key => {
    const g = target.groups.find(gr => gr.key === key);
    if (!g) return;
    const result = resolveGroupDamage(g, [], instances);
    dead[key] = result.dead;
    woundsLeftByGroup[key] = result.woundsLeftAfter;
    instances = instances.slice(result.instancesConsumed);
  });
  c.deadByGroup = dead;
  c.woundsLeftByGroup = woundsLeftByGroup;
}

// Reparte um array de instâncias de dano pelos grupos de alocação, pela
// mesma cascata de allocateDamage (excesso só passa ao próximo grupo
// quando o atual fica sem modelos vivos), mas sem mutar nada — usado para
// saber ANTECIPADAMENTE que instâncias de Devastating Wounds (sem save)
// tocam a cada grupo, antes de se saber os saves normais (que são
// resolvidos depois, grupo a grupo, no fluxo de "saves efetivos
// diferentes").
function splitInstancesByGroup(target, instances) {
  const c = state.cycle;
  const order = (c.allocOrder && c.allocOrder.length) ? c.allocOrder : target.groups.map(g => g.key);
  let remaining = instances || [];
  const byGroup = {};
  order.forEach(key => {
    const g = target.groups.find(gr => gr.key === key);
    if (!g) { byGroup[key] = []; return; }
    const result = resolveGroupDamage(g, [], remaining);
    byGroup[key] = remaining.slice(0, result.instancesConsumed);
    remaining = remaining.slice(result.instancesConsumed);
  });
  return byGroup;
}

// woundsLeftByGroup (opcional): quantas wounds ficam no modelo atual de
// cada grupo depois deste ataque — persiste para o próximo ataque em vez
// de reiniciar sempre a "cheio" (ver resolveGroupDamage).
function applyDeaths(target, deadByGroup, woundsLeftByGroup) {
  [state.setup.playerA, state.setup.playerB].forEach(player => {
    player.units.forEach(u => {
      if (u.id !== target.id) return;
      u.groups.forEach(g => {
        g.liveCount = Math.max(0, g.liveCount - (deadByGroup[g.key] || 0));
        if (woundsLeftByGroup && woundsLeftByGroup[g.key] != null) {
          g.woundsRemainingOnCurrent = g.liveCount > 0 ? woundsLeftByGroup[g.key] : g.stats.W;
        }
      });
    });
  });
}

function renderPicker(instances, phaseKey) {
  const card = el("div", { class: "card" });
  const hitStat = phaseKey === "fight" ? "WS" : "BS";
  card.appendChild(el("h2", { text: (phaseKey === "fight" ? "Fight Phase" : "Shooting Phase") + " — Unidade, arma e alvo" }));
  const c = state.cycle;

  // Shooting Phase: só o jogador ativo (activePlayer()) dispara, por isso o
  // atacante só pode ser uma unidade dele. Fight Phase: ambos os jogadores
  // lutam, alternadamente, dentro da mesma fase — mantém as duas listas
  // juntas (filtrar por jogador aqui impediria escolher a unidade certa
  // quando fosse a vez do adversário lutar).
  const activeOwner = state.game.activePlayerKey === "playerA" ? "A" : "B";
  const actedThisPhase = actedSetForCurrentPhase();
  const attackerInstances = (phaseKey === "shooting" ? instances.filter(u => u.owner === activeOwner) : instances)
    .filter(u => !actedThisPhase.includes(String(u.id)));

  const f1 = el("div", { class: "field" });
  f1.appendChild(el("label", { text: "Unidade atacante" + (phaseKey === "shooting" ? " (" + activePlayerName() + ")" : "") }));
  const sel1 = el("select");
  sel1.appendChild(el("option", { value: "", text: "— escolher —" }));
  attackerInstances.forEach(u => {
    const o = el("option", { value: u.id, text: u.ownerName + ": " + unitLiveLabel(u) });
    if (String(u.id) === String(c.attackerId)) o.selected = true;
    sel1.appendChild(o);
  });
  sel1.onchange = e => {
    c.attackerId = e.target.value; c.weaponIdx = "";
    c.rapidFireHalfRange = null; c.meltaHalfRange = null; c.blastCleaveModels = null;
    c.abilityAttacksAdjust = 0;
    c.exhortationAsked = null; c.exhortationUsing = false; c.exhortationTargetId = ""; c.exhortationMortalWounds = null;
    render();
  };
  f1.appendChild(sel1);
  card.appendChild(f1);

  const attacker = findInstance(c.attackerId);
  const checklistText = unitWeaponChecklistText(attacker, phaseKey);
  if (checklistText) {
    card.appendChild(el("div", { class: "step-hint", text: checklistText, style: "margin:8px 0;padding:8px;background:var(--surface2);border-radius:6px;" }));
  }

  // Desfazer parcial (A): uma unidade marcada "já terminou esta fase" some
  // do dropdown acima e fica presa — sem isto, o único jeito de a destravar
  // era um reset total ao jogo. "Reabrir" só tira o id do conjunto de
  // "acted"; NUNCA mexe no dano já aplicado nem nas armas já marcadas como
  // usadas (essas continuam corretamente indisponíveis para reescolher).
  const actedUnitsHere = actedThisPhase.map(id => findInstance(id)).filter(Boolean);
  if (actedUnitsHere.length > 0) {
    const reopenCard = el("div", { class: "step-hint", style: "margin:8px 0;padding:8px;background:var(--surface2);border-radius:6px;" });
    reopenCard.appendChild(el("div", { text: "Unidades que já terminaram esta fase:", style: "font-weight:600;margin-bottom:4px;" }));
    actedUnitsHere.forEach(u => {
      // Continuam listadas (não desaparecem) e selecionáveis depois de
      // "Reabrir" — para corrigir um erro, Fire Overwatch, Death Blow, etc.
      // A cinzento + ✓ para não se confundirem com unidades ainda por atuar.
      const row = el("div", { style: "display:flex;align-items:center;justify-content:space-between;gap:8px;margin-top:4px;color:var(--text-sec);" });
      row.appendChild(el("span", { text: "✓ " + u.ownerName + ": " + unitLiveLabel(u) + " — já atacou nesta fase" }));
      const btn = el("button", { class: "small", text: "Reabrir esta unidade nesta fase" });
      btn.onclick = () => {
        const arr = actedSetForCurrentPhase();
        const idx = arr.indexOf(String(u.id));
        if (idx !== -1) arr.splice(idx, 1);
        render();
      };
      row.appendChild(btn);
      reopenCard.appendChild(row);
    });
    card.appendChild(reopenCard);
  }

  // EXHORTATION OF RAGE (Chaplain with Jump Pack): opcional, Fight Phase,
  // antes dos ataques normais desta unidade — o jogador decide se usa, sem
  // a app decidir sozinha (nem a condição de Engagement Range, nem o valor
  // final de mortal wounds, que o jogador resolve fisicamente com 1D6 e,
  // se aplicável, 1D3). Bloqueia a escolha de arma/alvo do ataque normal
  // até estar resolvido, tal como as outras condições desta app.
  if (attacker && phaseKey === "fight" && c.exhortationAsked === null) {
    const hasExhortation = attacker.datasheetNames.some(name => {
      const ds = findDatasheet(library, name);
      return ds && ds.exhortationOfRage;
    });
    if (hasExhortation) {
      card.appendChild(renderRollerBadge("attacker", attacker.ownerName + " (" + unitLiveLabel(attacker) + ")", "Exhortation of Rage (Chaplain) — opcional, antes dos ataques normais desta unidade."));
      card.appendChild(el("div", { text: "⚔️ Exhortation of Rage: podes escolher uma unidade inimiga em Engagement Range e rolar 1D6 — 4-5: D3 mortal wounds; 6: 3 mortal wounds fixas. É opcional.", style: "color:var(--gold);font-weight:600;font-size:13px;margin-bottom:8px;" }));
      const useSel = el("select");
      [["", "— escolher —"], ["no", "Não usar"], ["yes", "Sim, usar"]].forEach(([v, t]) => useSel.appendChild(el("option", { value: v, text: t })));
      if (c.exhortationUsing) useSel.value = "yes";
      useSel.onchange = e => {
        if (e.target.value === "no") { c.exhortationAsked = true; render(); }
        else if (e.target.value === "yes") { c.exhortationUsing = true; render(); }
      };
      card.appendChild(useSel);
      if (c.exhortationUsing) {
        const targetRow = el("div", { class: "field" });
        targetRow.style.marginTop = "10px";
        targetRow.appendChild(el("label", { text: "Unidade inimiga alvo (dentro de Engagement Range)" }));
        const targetSel = el("select");
        targetSel.appendChild(el("option", { value: "", text: "— escolher —" }));
        instances.filter(u => u.owner !== attacker.owner).forEach(u => {
          const o = el("option", { value: u.id, text: u.ownerName + ": " + unitLiveLabel(u) });
          if (String(u.id) === String(c.exhortationTargetId)) o.selected = true;
          targetSel.appendChild(o);
        });
        targetSel.onchange = e => { c.exhortationTargetId = e.target.value; render(); };
        targetRow.appendChild(targetSel);
        card.appendChild(targetRow);

        if (c.exhortationTargetId) {
          const mwRow = el("div", { class: "field" });
          mwRow.style.marginTop = "10px";
          mwRow.appendChild(el("label", { text: "Rola 1D6: 1-3 sem efeito · 4-5 rola também 1D3 · 6 são sempre 3. Quantas mortal wounds resultaram?" }));
          const mwInp = el("input", { type: "number" });
          mwInp.min = "0"; mwInp.max = "3"; mwInp.value = c.exhortationMortalWounds != null ? c.exhortationMortalWounds : 0;
          mwInp.oninput = e => { c.exhortationMortalWounds = Math.max(0, Math.min(3, parseInt(e.target.value) || 0)); };
          mwRow.appendChild(mwInp);
          card.appendChild(mwRow);
          const confirmBtn = el("button", { class: "primary", text: "Confirmar Exhortation of Rage →" });
          confirmBtn.style.cssText = "width:100%;margin-top:8px;";
          confirmBtn.onclick = () => {
            const mw = c.exhortationMortalWounds || 0;
            if (mw > 0) {
              const realExTarget = findRealUnit(c.exhortationTargetId);
              if (realExTarget) {
                const order = realExTarget.groups.map(g => g.key);
                // Cada mortal wound é 1 instância separada de dano=1 (nunca
                // um "pool" de 1 instância só com o total) — mesma regra já
                // aplicada a Devastating Wounds: só o dano parcial no MESMO
                // modelo persiste entre instâncias consecutivas, o resto
                // passa ao próximo modelo/grupo quando o atual morre.
                let instancesArr = Array(mw).fill(1);
                const dead = {}; const woundsLeftByGroup = {};
                order.forEach(key => {
                  const g = realExTarget.groups.find(gr => gr.key === key);
                  if (!g) return;
                  const result = resolveGroupDamage(g, [], instancesArr);
                  dead[key] = result.dead;
                  woundsLeftByGroup[key] = result.woundsLeftAfter;
                  instancesArr = instancesArr.slice(result.instancesConsumed);
                });
                applyDeaths(realExTarget, dead, woundsLeftByGroup);
              }
            }
            c.exhortationAsked = true;
            render();
          };
          card.appendChild(confirmBtn);
        }
      }
      return card;
    }
  }

  if (attacker && phaseKey === "shooting") {
    const ef = el("div", { class: "field" });
    ef.appendChild(el("label", { text: "Esta unidade está engaged (Engagement Range) com…" }));
    const esel = el("select");
    esel.appendChild(el("option", { value: "", text: "— não está engaged —" }));
    const realA0 = findRealUnit(attacker.id);
    instances.filter(u => u.owner !== attacker.owner && totalLive(u) > 0).forEach(u => {
      const o = el("option", { value: u.id, text: u.ownerName + ": " + unitLiveLabel(u) });
      if (realA0 && String(realA0.engagedWithUnitId) === String(u.id)) o.selected = true;
      esel.appendChild(o);
    });
    esel.onchange = e => {
      const realA = findRealUnit(attacker.id);
      if (realA) realA.engagedWithUnitId = e.target.value || null;
      c.weaponIdx = ""; c.targetId = "";
      render();
    };
    ef.appendChild(esel);
    if (engagedEnemyOf(attacker)) ef.appendChild(el("div", { class: "step-hint", text: unitIsMV(attacker) ? "MONSTER/VEHICLE engaged: todas as armas, mas as que não são [CLOSE-QUARTERS] levam -1 ao acertar e [BLAST] não pode visar a unidade engaged." : "Engaged: só armas [CLOSE-QUARTERS], e só a unidade engaged como alvo." }));
    card.appendChild(ef);
  }

  const attackerWeapons = attacker ? weaponsForPhase(attacker, phaseKey) : [];
  const availableWeaponCount = attacker ? attackerWeapons.filter(w => !isWeaponUsed(attacker.id, w) && !weaponBlockedReason(attacker, w, phaseKey)).length : 0;
  const showSource = attacker && attacker.datasheetNames.length > 1;
  if (attacker) {
    const f2 = el("div", { class: "field" });
    f2.appendChild(el("label", { text: phaseKey === "fight" ? "Arma (combate)" : "Arma (tiro)" }));
    if (attackerWeapons.length === 0) {
      f2.appendChild(el("div", { class: "step-hint", text: phaseKey === "fight" ? "Esta unidade não tem armas de combate." : "Esta unidade não tem armas de tiro." }));
    } else if (availableWeaponCount === 0) {
      const blockedAll = attackerWeapons.filter(w => !isWeaponUsed(attacker.id, w) && weaponBlockedReason(attacker, w, phaseKey));
      f2.appendChild(el("div", { class: "step-hint", text: blockedAll.length ? "Nenhuma arma disponível: " + weaponBlockedReason(attacker, blockedAll[0], phaseKey) + "." : "Esta unidade já usou todas as armas disponíveis nesta fase." }));
    } else {
      const sel2 = el("select");
      sel2.appendChild(el("option", { value: "", text: "— escolher —" }));
      attackerWeapons.forEach((w, i) => {
        // Cada arma dispara/luta uma vez por fase — não voltar a oferecer
        // uma arma já usada nesta ativação enquanto a unidade continuar
        // selecionada via "resolver outro ataque com esta unidade".
        if (isWeaponUsed(attacker.id, w) || weaponBlockedReason(attacker, w, phaseKey)) return;
        const label = w.name + (showSource ? " [" + w.sourceDatasheet + "]" : "") + " (A:" + w.A + " " + hitStat + ":" + toHitValue(w, phaseKey) + " S:" + w.S + " AP:" + w.AP + " D:" + w.D + ")";
        const o = el("option", { value: i, text: label });
        if (String(i) === String(c.weaponIdx)) o.selected = true;
        sel2.appendChild(o);
      });
      sel2.onchange = e => {
        c.weaponIdx = e.target.value;
        c.rapidFireHalfRange = null; c.meltaHalfRange = null;
        c.abilityAttacksAdjust = 0;
        render();
      };
      f2.appendChild(sel2);
    }
    card.appendChild(f2);

    // Regra geral (bug bloqueante 01/10/2026): nenhum ecrã pode exigir uma
    // ação que só existe noutro ecrã já fechado. "Confirmar e terminar esta
    // unidade" só existia no ecrã de Resultado do ÚLTIMO ataque — uma
    // unidade que ficasse sem armas disponíveis (todas usadas, ou nenhuma
    // para esta fase) depois de escolher "resolver outro ataque com esta
    // unidade" ficava sem nenhuma ação possível aqui. Estes dois botões
    // ficam sempre disponíveis diretamente no picker nesse estado: terminar
    // a unidade (sem precisar de resolver outro ataque fictício) e desfazer
    // o último ataque desta unidade (reabre a última arma usada e repõe os
    // modelos mortos), usando os mesmos mecanismos já existentes
    // (markUnitActedThisPhase, undoLastAttack).
    if (availableWeaponCount === 0) {
      const stuckCard = el("div", { style: "margin-top:8px;display:flex;flex-direction:column;gap:6px;" });
      const endBtn = el("button", { class: "primary", text: "Terminar esta unidade nesta fase" });
      endBtn.onclick = () => {
        markUnitActedThisPhase(attacker.id);
        state.cycle = emptyCycle();
        render();
      };
      stuckCard.appendChild(endBtn);
      const lastEntry = state.attackLog[0];
      if (lastEntry && String(lastEntry.attackerId) === String(attacker.id)) {
        const undoBtn = el("button", { text: "Desfazer último ataque desta unidade" });
        undoBtn.onclick = () => {
          undoLastAttack();
          c.weaponIdx = ""; c.targetId = "";
          c.rapidFireHalfRange = null; c.meltaHalfRange = null; c.blastCleaveModels = null;
          c.abilityAttacksAdjust = 0;
          render();
        };
        stuckCard.appendChild(undoBtn);
      }
      card.appendChild(stuckCard);
    }
  }

  const f3 = el("div", { class: "field" });
  f3.appendChild(el("label", { text: "Unidade alvo" }));
  const sel3 = el("select");
  sel3.appendChild(el("option", { value: "", text: "— escolher —" }));
  const engagedForTargets = phaseKey === "shooting" ? engagedEnemyOf(attacker) : null;
  const pickedWeaponForTargets = attacker && c.weaponIdx !== "" ? attackerWeapons[c.weaponIdx] : null;
  const engagedOnlyTarget = engagedForTargets && !(pickedWeaponForTargets ? weaponSourceIsMV(pickedWeaponForTargets) : unitIsMV(attacker));
  instances.filter(u => (!attacker || u.owner !== attacker.owner) && (!engagedOnlyTarget || String(u.id) === String(engagedForTargets.id))).forEach(u => {
    const o = el("option", { value: u.id, text: u.ownerName + ": " + unitLiveLabel(u) });
    if (String(u.id) === String(c.targetId)) o.selected = true;
    sel3.appendChild(o);
  });
  sel3.onchange = e => {
    c.targetId = e.target.value;
    c.rapidFireHalfRange = null; c.meltaHalfRange = null; c.blastCleaveModels = null;
    c.abilityAttacksAdjust = 0;
    render();
  };
  f3.appendChild(sel3);
  card.appendChild(f3);

  const target = findInstance(c.targetId);
  const weapon = conditionalWeaponKeywords(attacker, attacker && c.weaponIdx !== "" ? attackerWeapons[c.weaponIdx] : null, target);

  // RAPID FIRE X / CLEAVE X / MELTA X / BLAST X: a app nunca decide a
  // condição (alcance medido, tamanho do alvo) — só pergunta e aplica o
  // bónus depois de o jogador confirmar. Sem nenhuma destas keywords na
  // arma escolhida, nada disto aparece e o comportamento fica inalterado.
  if (weapon) {
    const rapidFireX = keywordValue(weapon, "RAPID FIRE");
    const meltaX = keywordValue(weapon, "MELTA");
    const cleaveX = keywordValue(weapon, "CLEAVE");
    const blastX = keywordValue(weapon, "BLAST");

    if (rapidFireX !== null) {
      const f = el("div", { class: "field" });
      f.appendChild(el("label", { text: "RAPID FIRE " + rapidFireX + " — estás a metade do alcance ou menos?" }));
      const sel = el("select");
      [["", "— escolher —"], ["yes", "Sim"], ["no", "Não"]].forEach(([v, t]) => {
        const o = el("option", { value: v, text: t });
        if ((v === "yes" && c.rapidFireHalfRange === true) || (v === "no" && c.rapidFireHalfRange === false)) o.selected = true;
        sel.appendChild(o);
      });
      sel.onchange = e => { c.rapidFireHalfRange = e.target.value === "" ? null : e.target.value === "yes"; render(); };
      f.appendChild(sel);
      card.appendChild(f);
    }
    if (meltaX !== null) {
      const f = el("div", { class: "field" });
      f.appendChild(el("label", { text: "MELTA " + meltaX + " — estás a metade do alcance ou menos?" }));
      const sel = el("select");
      [["", "— escolher —"], ["yes", "Sim"], ["no", "Não"]].forEach(([v, t]) => {
        const o = el("option", { value: v, text: t });
        if ((v === "yes" && c.meltaHalfRange === true) || (v === "no" && c.meltaHalfRange === false)) o.selected = true;
        sel.appendChild(o);
      });
      sel.onchange = e => { c.meltaHalfRange = e.target.value === "" ? null : e.target.value === "yes"; render(); };
      f.appendChild(sel);
      card.appendChild(f);
    }
    if (cleaveX !== null || blastX !== null) {
      const f = el("div", { class: "field" });
      f.appendChild(el("label", { text: (cleaveX !== null ? "CLEAVE " + cleaveX : "BLAST " + blastX) + " — quantos modelos tem a unidade alvo?" }));
      const inp = el("input", { type: "number" });
      inp.min = "0";
      if (c.blastCleaveModels != null) inp.value = c.blastCleaveModels;
      inp.oninput = e => { c.blastCleaveModels = e.target.value === "" ? null : Math.max(0, parseInt(e.target.value, 10) || 0); render(); };
      f.appendChild(inp);
      card.appendChild(f);
    }

    // Ajuste manual genérico ao Attacks — para abilities de UNIDADE que o
    // sistema de keywords acima não cobre porque não estão na arma (ex:
    // Dakkablitz +6A no Blitzkannon, Hail of Bolts +2A nos Bolt Rifles,
    // Da Biggest and da Best +4A durante o Waaagh!). Fica sempre visível,
    // independente da arma escolhida; o jogador confirma o valor que sabe
    // que se aplica — a app nunca decide a condição sozinha.
    const abilityField = el("div", { class: "field" });
    abilityField.appendChild(el("label", { text: "Ajuste manual de Attacks (ability de unidade)" }));
    abilityField.appendChild(el("div", { class: "step-hint", text: "Para bónus não cobertos acima — ex: Dakkablitz +6A, Hail of Bolts +2A, Da Biggest and da Best +4A. Confirma só o que sabes que se aplica agora." }));
    abilityField.appendChild(renderAdjustControl(c.abilityAttacksAdjust, v => { c.abilityAttacksAdjust = Math.max(-20, Math.min(20, v)); render(); }));
    card.appendChild(abilityField);
  }

  const startBtn = el("button", { class: "primary", text: "Iniciar ciclo de ataque →" });
  startBtn.style.width = "100%";
  const blastVsEngaged = !!(phaseKey === "shooting" && weapon && target && hasKeyword(weapon, "BLAST") && engagedEnemyOf(attacker) && String(engagedEnemyOf(attacker).id) === String(target.id));
  if (blastVsEngaged) card.appendChild(el("div", { class: "step-hint", text: "⚠️ [BLAST] não pode visar uma unidade em Engagement Range da tua — escolhe outra arma ou outro alvo.", style: "color:var(--gold);font-weight:600;" }));
  startBtn.disabled = !(attacker && weapon && target && weaponPreCycleQuestionsAnswered(weapon, c)) || blastVsEngaged;
  startBtn.onclick = () => {
    c.step = 1; c.hits = null; c.wounds = null; c.failedSaves = null;
    c.allocOrder = target.groups.length > 1 ? null : target.groups.map(g => g.key);
    c.manualDamage = null; c.deadByGroup = null;
    c.hitAdjust = 0; c.bsAdjust = 0; c.woundAdjust = 0; c.saveAdjust = 0;
    c.critWounds = null; c.critInstances = null; c.critInstancesByGroup = null;
    c.sustainedHits = null; c.fnpSuccesses = null; c.fnpBase = null; c.fnpEffectiveDamage = null; c.fnpConditionAnswered = null; c.attacksRolled = null;
    c.heavyStationary = null; c.chargedThisTurn = null; c.lethalHitCrits = null;
    c.groupFlow = null; c.groupCursor = 0; c.woundsPool = 0; c.groupResults = {};
    c.deathScreamAsked = null; c.disruptionApplied = null;
    c.modelsAttacking = null;
    c.deadlyDemiseAsked = null; c.deadlyDemiseRoll = null; c.deadlyDemiseTriggered = false;
    c.hazardousAsked = null; c.hazardousFailCount = null; c.hazardousAllocOrder = null; c.hazardousResult = null;
    c.hazardousFnpDone = null; c.hazardousFnpAnswered = null; c.hazardousFnpSuccesses = null;
    c.critMwAsked = null; c.critMwCritCount = null; c.critMwRoll = null;
    c.symbioticApplied = false; c.grislySelected = null; c.grislyAsked = false; c.suppressApplied = false;
    c.saboteurHit = null; c.saboteurWound = null; c.feederApplied = false; c.nodeLashWound = null; c.askHitAnswer = null;
    render();
  };
  card.appendChild(startBtn);
  return card;
}

function renderAdjustControl(value, onChange) {
  const wrap = el("span", { class: "adjust-control" });
  const minus = el("button", { class: "small", text: "−" });
  minus.type = "button";
  minus.onclick = () => onChange((value || 0) - 1);
  const val = el("span", { class: "adjust-value", text: (value > 0 ? "+" : "") + value });
  const plus = el("button", { class: "small", text: "+" });
  plus.type = "button";
  plus.onclick = () => onChange((value || 0) + 1);
  wrap.appendChild(minus);
  wrap.appendChild(val);
  wrap.appendChild(plus);
  return wrap;
}
function renderNumberStep(opts) {
  const card = el("div", { class: "card" });
  const max = (typeof opts.max === "number" && isFinite(opts.max)) ? Math.max(0, opts.max) : null;
  // "Corrigir passo anterior": navega entre PASSOS confirmados (diferente
  // do "desfazer" da grelha, que só tira o último dado clicado). Mantém a
  // arma/alvo e todos os outros passos já confirmados — só volta a abrir
  // este passo para editar, com o valor anterior pré-preenchido.
  if (opts.onBack) {
    const backBtn = el("button", { class: "small", text: "← Corrigir passo anterior" });
    backBtn.style.marginBottom = "10px";
    backBtn.onclick = opts.onBack;
    card.appendChild(backBtn);
  }
  if (opts.roller) card.appendChild(renderRollerBadge(opts.roller, opts.rollerName, opts.rollWhy));
  // opts.rollsDice: só true nos passos que pedem dados NOVOS (attacks/hits/
  // wounds/saves/FNP) — nunca nos que recontam dados já rolados noutro passo
  // (Sustained Hits, Devastating Wounds críticos, Lethal Hits), onde "lança
  // X dados" seria uma instrução errada.
  // opts.diceCount: só nos passos onde o Nº de dados FÍSICOS a lançar é
  // diferente do valor máximo do campo (ex: Attacks aleatório de N modelos —
  // o jogador lança N dados e SOMA, mas o campo aceita até N×valor máximo
  // da notação). Sem isto, assume-se max (hits/wounds/saves: 1 dado por
  // tentativa, por isso os dois coincidem).
  const diceCount = (typeof opts.diceCount === "number") ? opts.diceCount : max;
  if (opts.rollsDice && diceCount !== null) {
    card.appendChild(el("div", { class: "dice-call", text: "🎲 Lança " + diceCount + (diceCount === 1 ? " dado" : " dados") + "." }));
  }
  card.appendChild(el("div", { class: "step-hint", text: opts.hint }));
  card.appendChild(el("h3", { text: opts.title }));
  if (opts.bigNumber) card.appendChild(el("div", { class: "threshold-number", text: opts.bigNumber }));
  // opts.explainLine: uma linha discreta a narrar a regra que produziu o
  // limiar acima (S vs T no ferir, Sv/AP/InvSv no salvar) — construída a
  // partir das MESMAS variáveis que calcularam esse limiar, nunca recalcula
  // nada à parte, por isso nunca pode contradizer o número mostrado.
  if (opts.explainLine) card.appendChild(el("div", { class: "step-hint", text: opts.explainLine, style: "font-size:11px;color:var(--text-sec);margin-top:-4px;margin-bottom:8px;" }));
  // opts.warning: aviso visível (gold/bold), distinto do explainLine
  // discreto — usado quando o jogador está prestes a fazer algo que a app
  // não pode impedir sozinha, mas quer chamar a atenção (ex: ajuste ao Hit
  // roll acima de ±1, que a 11ª edição não permite, mas o Hit não trava).
  if (opts.warning) card.appendChild(el("div", { text: "⚠️ " + opts.warning, style: "color:var(--gold);font-weight:600;font-size:12px;margin-bottom:8px;" }));
  if (opts.bonusChips && opts.bonusChips.length) {
    const chipRow = el("div", { class: "bonus-chip-row" });
    opts.bonusChips.forEach(t => chipRow.appendChild(el("span", { class: "bonus-chip", text: t })));
    card.appendChild(chipRow);
  }
  const c = state.cycle;
  // threshold === null significa "este passo só tem UM valor a introduzir"
  // (o resultado já resolvido de um dado de notação variável da própria
  // arma, ex: "rolaste D3, saiu quanto?", ou Damage variável) — não há
  // sucesso/falha nenhum para comparar. A grelha 1-6 não se aplica: nesse
  // modo ela contaria CLIQUES, não valores (clicar 3 vezes num D3 registava
  // "3" mesmo que as faces fossem 6,5,4). Só digitar o número já resolvido.
  const singleValueStep = opts.threshold === null;

  // opts.adjust (um controlo, rótulo por defeito) ou opts.adjusts (vários,
  // cada um com o seu rótulo — ex: BS e Hit roll separados no passo de Hit).
  const adjustList = opts.adjusts || (opts.adjust ? [Object.assign({ label: "Ajuste manual (stratagems, abilities):" }, opts.adjust)] : []);
  adjustList.forEach(a => {
    const row = el("div", { class: "adjust-row" });
    row.appendChild(el("span", { class: "step-hint", text: a.label }));
    row.appendChild(renderAdjustControl(a.value, a.onChange));
    card.appendChild(row);
  });

  if (max !== null && opts.countLabel) {
    card.appendChild(el("div", { class: "step-hint", text: opts.countLabel + " — máximo " + max + " nesta etapa", style: "color:var(--gold);" }));
  }

  // O ditado por voz dita vários números para SOMAR sucessos (hits/wounds/
  // saves) — não faz sentido para um passo de "diz UM número já resolvido",
  // pela mesma razão que a grelha de dados também fica desligada aí.
  if (!singleValueStep) card.appendChild(renderVoiceControl(opts, max));
  const voiceStatus = (c.voice[opts.stepKey] || {}).status;
  if (voiceStatus === "review") return card;

  const body = el("div");
  if (singleValueStep) {
    const inp = el("input", { type: "number" }); inp.min = "0";
    if (max !== null) inp.max = String(max);
    let val = opts.initialValue != null ? opts.initialValue : 0;
    inp.value = val;
    inp.oninput = e => {
      let n = Math.max(0, parseInt(e.target.value) || 0);
      if (max !== null && n > max) { n = max; e.target.value = max; }
      val = n;
    };
    body.appendChild(inp);
    const btn = el("button", { class: "primary", text: opts.confirmLabel || "Confirmar" });
    btn.style.width = "100%"; btn.style.marginTop = "8px";
    btn.onclick = () => opts.onConfirm(val);
    body.appendChild(btn);
  } else {
    // Campo para digitar + grelha 1-6 sempre visíveis ao mesmo tempo — sem
    // toggle a esconder um dos dois. No telemóvel costuma ser mais rápido
    // ir clicando a grelha à medida que lês os dados físicos; o campo
    // continua ali para quem preferir digitar o total diretamente. Clicar
    // num dado atualiza sempre o campo para refletir a contagem atual.
    // opts.invertThreshold: usado nos passos de "saves falhados" — o
    // threshold aí é o que o ALVO precisa para SALVAR (defender-se), por
    // isso o que interessa contar é o oposto: quantos resultados ficaram
    // ABAIXO do threshold (esses é que falham o save e causam dano). Sem
    // isto, contar ">= threshold" na grelha estaria a somar os saves que
    // PASSARAM, invertendo o resultado.
    const rolls = c.diceRolls[opts.stepKey] || (c.diceRolls[opts.stepKey] = []);
    const meetsThreshold = r => opts.invertThreshold ? r < opts.threshold : r >= opts.threshold;
    const successesFromRolls = rolls.filter(meetsThreshold).length;
    // Sem dados clicados ainda (rolls vazio, o caso normal ao (re)entrar
    // neste passo), usa o valor previamente confirmado se vieres de um
    // "Corrigir passo anterior" — assim que clicas um dado, a grelha manda.
    let val = (rolls.length === 0 && opts.initialValue != null) ? opts.initialValue : successesFromRolls;

    const inp = el("input", { type: "number" }); inp.min = "0";
    if (max !== null) inp.max = String(max);
    inp.value = val;
    inp.oninput = e => {
      let n = Math.max(0, parseInt(e.target.value) || 0);
      if (max !== null && n > max) { n = max; e.target.value = max; }
      val = n;
    };
    body.appendChild(inp);

    const atMax = max !== null && rolls.length >= max;
    const grid = el("div", { class: "diegrid" });
    for (let n = 1; n <= 6; n++) {
      const isHit = meetsThreshold(n);
      const btn = el("button", { class: isHit ? "hit" : "", text: String(n) });
      btn.disabled = atMax;
      btn.onclick = () => { if (!(max !== null && rolls.length >= max)) { rolls.push(n); render(); } };
      grid.appendChild(btn);
    }
    body.appendChild(grid);
    const tally = el("div", { class: "tally" });
    tally.appendChild(document.createTextNode(rolls.length + (max !== null ? "/" + max : "") + " dados registados — "));
    tally.appendChild(el("b", { text: successesFromRolls + (opts.invertThreshold ? " falha(s)" : " sucesso(s)"), style: "color:var(--text)" }));
    if (rolls.length > 0) {
      const undoBtn = el("button", { class: "small", text: "desfazer" });
      undoBtn.style.marginLeft = "8px";
      undoBtn.onclick = () => { rolls.pop(); render(); };
      tally.appendChild(undoBtn);
    }
    body.appendChild(tally);
    if (atMax) body.appendChild(el("div", { class: "step-hint", text: "Máximo atingido — usa \"desfazer\" para tirar um dado, ou digita o número diretamente." }));
    const btn = el("button", { class: "primary", text: opts.confirmLabel || "Confirmar" });
    btn.style.width = "100%"; btn.style.marginTop = "8px";
    btn.onclick = () => { c.diceRolls[opts.stepKey] = []; opts.onConfirm(val); };
    body.appendChild(btn);
  }
  card.appendChild(body);

  return card;
}

function renderVoiceControl(opts, max) {
  const c = state.cycle;
  const stepKey = opts.stepKey;
  if (!c.voice[stepKey]) c.voice[stepKey] = { status: "idle" };
  const v = c.voice[stepKey];
  const Ctor = getSpeechRecognitionCtor();
  const wrap = el("div");

  if (!Ctor) {
    const row = el("div", { class: "voice-row" });
    const btn = el("button", { class: "mic-btn", text: "🎤" });
    btn.disabled = true;
    row.appendChild(btn);
    row.appendChild(el("div", { class: "voice-status", text: "Ditado por voz não suportado neste browser — usa o clique ou o teclado." }));
    wrap.appendChild(row);
    return wrap;
  }

  if (v.status === "review") {
    const panel = el("div", { class: "voice-review" });
    panel.appendChild(el("div", { class: "step-hint", text: "Confere os resultados antes de confirmar — corrige ou remove o que não bateu certo." }));
    const chips = el("div", { class: "voice-chips" });
    v.entries.forEach((entry, i) => {
      const chip = el("div", { class: "voice-chip" + (entry.value === null ? " invalid" : "") });
      chip.appendChild(el("div", { class: "raw", text: "\"" + entry.raw + "\"" }));
      const inp = el("input", { type: "number" });
      inp.min = "1"; inp.max = "6";
      inp.value = entry.value !== null ? entry.value : "";
      inp.placeholder = "?";
      inp.oninput = e => {
        const n = parseInt(e.target.value, 10);
        entry.value = (n >= 1 && n <= 6) ? n : null;
        render();
      };
      chip.appendChild(inp);
      const rm = el("button", { text: "✕" });
      rm.onclick = () => { v.entries.splice(i, 1); render(); };
      chip.appendChild(rm);
      chips.appendChild(chip);
    });
    panel.appendChild(chips);
    const addBtn = el("button", { class: "small", text: "+ Adicionar número" });
    addBtn.onclick = () => { v.entries.push({ raw: "manual", value: null }); render(); };
    panel.appendChild(addBtn);

    const validValues = v.entries.map(e => e.value).filter(x => x !== null);
    const invalidCount = v.entries.length - validValues.length;
    const overMax = max !== null && validValues.length > max;
    // Mesma inversão que a grelha de dados: nos passos de "saves falhados"
    // (opts.invertThreshold) o que conta é quem ficou ABAIXO do threshold
    // de salvar, não quem o passou.
    const meetsThreshold = x => opts.invertThreshold ? x < opts.threshold : x >= opts.threshold;
    const successes = opts.threshold === null ? validValues.length : validValues.filter(meetsThreshold).length;
    const summary = el("div", { class: "tally" });
    summary.textContent = validValues.length + (max !== null ? "/" + max : "") + " número(s) válido(s)"
      + (invalidCount > 0 ? ", " + invalidCount + " por corrigir/remover" : "")
      + " — " + successes + (opts.threshold === null ? " no total" : (opts.invertThreshold ? " falha(s)" : " sucesso(s)"));
    panel.appendChild(summary);

    const actionRow = el("div", { class: "row" });
    actionRow.style.cssText = "margin-top:8px;gap:8px;";
    const discardBtn = el("button", { text: "Descartar" });
    discardBtn.style.flex = "1";
    discardBtn.onclick = () => { c.voice[stepKey] = { status: "idle" }; render(); };
    const confirmBtn = el("button", { class: "primary", text: opts.confirmLabel || "Confirmar" });
    confirmBtn.style.flex = "1";
    confirmBtn.disabled = invalidCount > 0 || overMax;
    confirmBtn.onclick = () => {
      c.voice[stepKey] = { status: "idle" };
      opts.onConfirm(successes);
    };
    actionRow.appendChild(discardBtn);
    actionRow.appendChild(confirmBtn);
    panel.appendChild(actionRow);
    if (invalidCount > 0) {
      panel.appendChild(el("div", { class: "step-hint", text: "Corrige (digita 1-6) ou remove (✕) os números marcados a vermelho antes de confirmar." }));
    }
    if (overMax) {
      panel.appendChild(el("div", { class: "step-hint", text: "Reconheceste mais números válidos (" + validValues.length + ") do que o máximo desta etapa (" + max + ") — remove os que sobram antes de confirmar." }));
    }
    wrap.appendChild(panel);
    return wrap;
  }

  const row = el("div", { class: "voice-row" });
  const btn = el("button", { class: "mic-btn" + (v.status === "listening" ? " listening" : "") , text: "🎤" });
  const status = el("div", { class: "voice-status" + (v.status === "listening" ? " listening" : "") });
  if (v.status === "denied") {
    status.textContent = "Permissão de microfone recusada — usa o clique ou o teclado. Podes tentar de novo se mudares a permissão do browser.";
  } else if (v.status === "listening") {
    status.textContent = "A ouvir... diz os números separados por pausa (ex.: \"seis, três, cinco\") e depois toca no microfone para parar.";
  } else {
    status.textContent = "Dita os resultados em voz alta como alternativa ao clique (pt-PT).";
  }
  btn.onclick = () => {
    if (v.status === "listening") {
      if (v._recognition) { try { v._recognition.stop(); } catch (e) {} }
      return;
    }
    startVoiceListening(stepKey);
  };
  row.appendChild(btn);
  row.appendChild(status);
  wrap.appendChild(row);
  if (v.status === "listening" && v.interim) {
    wrap.appendChild(el("div", { class: "step-hint", text: "Reconhecido até agora: " + v.interim }));
  }
  return wrap;
}

function startVoiceListening(stepKey) {
  const c = state.cycle;
  const Ctor = getSpeechRecognitionCtor();
  const recognition = new Ctor();
  recognition.lang = "pt-PT";
  recognition.continuous = true;
  recognition.interimResults = true;
  let finalTranscript = "";

  c.voice[stepKey] = { status: "listening", _recognition: recognition, interim: "" };
  render();

  recognition.onresult = event => {
    let interim = "";
    for (let i = event.resultIndex; i < event.results.length; i++) {
      const transcript = event.results[i][0].transcript;
      if (event.results[i].isFinal) finalTranscript += " " + transcript;
      else interim += transcript;
    }
    if (c.voice[stepKey] && c.voice[stepKey].status === "listening") {
      c.voice[stepKey].interim = (finalTranscript + " " + interim).trim();
      render();
    }
  };
  recognition.onerror = event => {
    if (event.error === "not-allowed" || event.error === "service-not-allowed") {
      c.voice[stepKey] = { status: "denied" };
    } else {
      c.voice[stepKey] = { status: "idle" };
    }
    render();
  };
  recognition.onend = () => {
    const v = c.voice[stepKey];
    if (!v || v.status !== "listening") return; // já tratado por onerror (ex: recusado)
    const transcript = finalTranscript.trim() || v.interim || "";
    const entries = transcript ? parseSpokenNumbers(transcript) : [];
    c.voice[stepKey] = entries.length > 0 ? { status: "review", entries } : { status: "idle" };
    render();
  };

  try {
    recognition.start();
  } catch (e) {
    c.voice[stepKey] = { status: "idle" };
    render();
  }
}

// Restrições da 11ª (Bug D): (1) nenhum grupo CHARACTER antes de um grupo
// não-CHARACTER; (2) entre os não-CHARACTER, os grupos com um modelo já ferido
// vão primeiro. As setas que levariam a uma ordem inválida ficam desativadas.
function allocOrderIsValid(order, groups) {
  const isChar = k => k === "leader" || k === "support";
  const isWounded = k => { const g = groups.find(gr => gr.key === k); return !!g && g.woundsRemainingOnCurrent != null && g.woundsRemainingOnCurrent < g.stats.W; };
  let seenChar = false, seenUnwoundedNonChar = false;
  for (const k of order) {
    if (isChar(k)) { seenChar = true; continue; }
    if (seenChar) return false;                       // character antes de um não-character
    if (isWounded(k)) { if (seenUnwoundedNonChar) return false; } else seenUnwoundedNonChar = true;
  }
  return true;
}
function renderAllocOrderPicker(groups, onConfirm) {
  const wrap = el("div");
  const isCharacterGroup = key => key === "leader" || key === "support";
  const isWounded = key => { const g = groups.find(gr => gr.key === key); return !!g && g.woundsRemainingOnCurrent != null && g.woundsRemainingOnCurrent < g.stats.W; };
  // Ordem inicial (já válida): não-characters feridos, não-characters, characters.
  let order = groups.map(g => g.key).sort((a, b) => {
    const rank = k => isCharacterGroup(k) ? 2 : (isWounded(k) ? 0 : 1);
    return rank(a) - rank(b);
  });
  function swapValid(i, j) {
    const t = order.slice();
    [t[i], t[j]] = [t[j], t[i]];
    return allocOrderIsValid(t, groups);
  }
  function draw() {
    wrap.innerHTML = "";
    order.forEach((key, i) => {
      const g = groups.find(gr => gr.key === key);
      const row = el("div", { class: "allocgroup" });
      row.appendChild(el("span", { text: (i + 1) + ". " + g.label + " (vivos: " + g.liveCount + ", W:" + g.stats.W + ")" }));
      const btns = el("div", { class: "row" }); btns.style.gap = "4px";
      const up = el("button", { class: "small", text: "↑" }); up.disabled = i === 0 || !swapValid(i - 1, i);
      up.onclick = () => { if (!up.disabled) { [order[i - 1], order[i]] = [order[i], order[i - 1]]; draw(); } };
      const down = el("button", { class: "small", text: "↓" }); down.disabled = i === order.length - 1 || !swapValid(i, i + 1);
      down.onclick = () => { if (!down.disabled) { [order[i], order[i + 1]] = [order[i + 1], order[i]]; draw(); } };
      btns.appendChild(up); btns.appendChild(down);
      row.appendChild(btns);
      wrap.appendChild(row);
    });
    const confirmBtn = el("button", { class: "primary", text: "Confirmar ordem →" });
    confirmBtn.style.width = "100%"; confirmBtn.style.marginTop = "8px";
    confirmBtn.onclick = () => onConfirm(order);
    wrap.appendChild(confirmBtn);
  }
  draw();
  return wrap;
}

