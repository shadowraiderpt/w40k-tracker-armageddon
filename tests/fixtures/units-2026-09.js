// Fichas de setembro de 2026 (MFM v1.4), congeladas. Só para testes de MECANISMOS do motor
// que nenhuma ficha atual usa (Hail of Bolts, FNP por proximidade, etc.). A app não carrega isto.
const RAW_UNITS = {
  space_marines: [
    {"name":"Captain with Relic Shield","points":80,"source":"Wahapedia 11ª (datasheet Captain) | BSData 11ª","verifiedAt":"2026-09-28","pointsSource":"MFM v1.4, consultado 2026-09-28","keywords":["INFANTRY","CHARACTER","GRENADES","IMPERIUM","TACTICUS","CAPTAIN"],"stats":{"M":"6\"","T":4,"SV":"3+","InvSV":"4+","W":6,"LD":"6+","OC":1},
      "note":"Datasheet 'Captain' (11ª) com o equipamento relic shield; W 6 e InvSv 4+ já incluem o relic shield — não somar outra vez",
      "ranged_weapons":[{"name":"Heavy bolt pistol","keywords":["CLOSE-QUARTERS"],"range":"18\"","A":1,"BS":"2+","S":4,"AP":-1,"D":1}],
      "melee_weapons":[{"name":"Master-crafted power weapon","range":"Melee","A":6,"WS":"2+","S":5,"AP":-2,"D":2}],
      "abilities":["Finest Hour: once per battle, no início da Fight phase, até ao fim da fase esta unidade ganha +3 Attacks e a keyword Devastating Wounds",
        "Rites of Battle: once per battle round, quando esta unidade (ou, se for o Warlord, qualquer unidade do exército) usa um stratagem, esse stratagem custa -1CP (mínimo 0CP)"],
      "onceAbilities":[
        {"text":"Finest Hour: até ao fim da fase, esta unidade ganha +3 Attacks e a keyword Devastating Wounds.", "scope":"battle", "kind":"combat"},
        {"text":"Rites of Battle: o próximo stratagem usado por/para esta unidade (ou pelo exército, se for Warlord) custa -1CP (mínimo 0CP).", "scope":"battle_round", "kind":"stratagem"}
      ],
      "defaultCount":1, "leader_for":["Intercessor Squad"]},
    {"name":"Librarian","points":70,"source":"BSData 11ª (auditoria 28/09/2026)","verifiedAt":"2026-09-28","pointsSource":"MFM v1.4, consultado 2026-09-28","pointsTiers":[{"upTo":2,"bySize":{"1":70}},{"from":3,"bySize":{"1":80}}],"keywords":["INFANTRY","CHARACTER","PSYKER","EXPLOSIVES"],
      "abilities":["Psychic Hood: Feel No Pain 4+ vs ataques psíquicos (todos os modelos da unidade)",
        "Mental Fortress: a unidade liderada tem Invulnerable Save 4+ (o Librarian não tem InvSv próprio no datasheet)"],
      "fnpCondition":{"type":"weapon_keyword","keyword":"PSYCHIC"},
      "fnpScope":"unit",
      "invSvAura":4,
      "leadingOnly":["fnp","invSvAura"],
      "stats":{"M":"6\"","T":4,"SV":"3+","W":4,"LD":"6+","OC":1},
      "ranged_weapons":[
        {"name":"Bolt pistol","keywords":["CLOSE-QUARTERS"],"range":"12\"","A":1,"BS":"3+","S":4,"AP":0,"D":1},
        {"name":"Smite - witchfire","profileOf":"Smite","keywords":["PSYCHIC"],"range":"24\"","A":"D6","BS":"3+","S":5,"AP":-1,"D":"D3"},
        {"name":"Smite - focused witchfire","profileOf":"Smite","keywords":["DEVASTATING WOUNDS","HAZARDOUS","PSYCHIC"],"range":"24\"","A":"D6","BS":"3+","S":6,"AP":-2,"D":"D3"}
      ],
      "melee_weapons":[{"name":"Force weapon","keywords":["PSYCHIC"],"range":"Melee","A":4,"WS":"3+","S":6,"AP":-1,"D":"D3"}],
      "defaultCount":1, "leader_for":["Intercessor Squad"]},
    {"name":"Chaplain with Jump Pack","points":75,"source":"BSData 11ª (auditoria 28/09/2026)","verifiedAt":"2026-09-28","pointsSource":"MFM v1.4, consultado 2026-09-28","keywords":["INFANTRY","CHARACTER","JUMP PACK","EXPLOSIVES"],
      "abilities":["Exhortation of Rage: na Fight Phase, quando a unidade for selecionada para lutar (antes dos ataques normais), pode opcionalmente escolher uma unidade inimiga em Engagement Range e rolar 1D6 — 4-5: D3 mortal wounds; 6: 3 mortal wounds fixas",
        "Litany of Hate: this unit has +1 to wound rolls in melee (permanent)"],
      "exhortationOfRage": true,
      "meleeWoundBonus":1,
      "leadingOnly":["meleeWoundBonus"],
      "stats":{"M":"12\"","T":4,"SV":"3+","InvSV":"4+","W":4,"LD":"5+","OC":1},
      "ranged_weapons":[{"name":"Absolvor bolt pistol","keywords":["CLOSE-QUARTERS"],"range":"18\"","A":1,"BS":"3+","S":5,"AP":-1,"D":2}],
      "melee_weapons":[{"name":"Crozius arcanum","range":"Melee","A":5,"WS":"2+","S":6,"AP":-1,"D":2}],
      "defaultCount":1, "leader_for":["Vanguard Veteran Squad with Jump Packs"]},
    {"name":"Ancient","points":40,"source":"BSData 11ª (auditoria 28/09/2026)","verifiedAt":"2026-09-28","pointsSource":"MFM v1.4, consultado 2026-09-28","keywords":["INFANTRY","CHARACTER","EXPLOSIVES"],
      "abilities":["Unbreakable Resolve: este modelo tem Feel No Pain 4+ perto de objetivo ou a 6\" do centro",
        "Astartes Banner: enquanto este modelo lidera uma unidade, +1 Objective Control aos modelos dessa unidade (só informativo; texto do BSData 11ª)"],
      "fnpScope":"model",
      "fnpCondition":{"type":"ask","question":"Esta unidade está perto de um objetivo, ou a 6\\\" ou menos do centro da mesa, neste momento?"},
      "stats":{"M":"6\"","T":4,"SV":"3+","W":4,"LD":"6+","OC":1},
      "ranged_weapons":[
        {"name":"Bolt pistol","keywords":["CLOSE-QUARTERS"],"range":"12\"","A":1,"BS":"3+","S":4,"AP":0,"D":1},
        {"name":"Bolt rifle","keywords":["ASSAULT","HEAVY"],"range":"24\"","A":2,"BS":"3+","S":4,"AP":-1,"D":1}
      ],
      "melee_weapons":[{"name":"Close-combat weapon","range":"Melee","A":5,"WS":"2+","S":4,"AP":0,"D":1}],
      "defaultCount":1, "support_for":["Intercessor Squad"]},
    {"name":"Intercessor Squad","points":150,"source":"BSData 11ª (auditoria 28/09/2026)","verifiedAt":"2026-09-28","pointsSource":"MFM v1.4, consultado 2026-09-28","pointsBySize":{"5":80,"10":150},"keywords":["INFANTRY","EXPLOSIVES"],"stats":{"M":"6\"","T":4,"SV":"3+","W":2,"LD":"6+","OC":2},
      "abilities":["Hail of Bolts: ao ser selecionada para disparar, escolhe até 1 unidade inimiga visível; os Bolt rifles que a atacarem têm +2 Attacks"],
      "hailOfBolts":{"weapon":"Bolt rifle","attacks":2},
      "ranged_weapons":[
        {"name":"Bolt pistol","keywords":["CLOSE-QUARTERS"],"range":"12\"","A":1,"BS":"3+","S":4,"AP":0,"D":1},
        {"name":"Bolt rifle","keywords":["ASSAULT","HEAVY"],"range":"24\"","A":2,"BS":"3+","S":4,"AP":-1,"D":1},
        {"name":"Grenade launcher - frag","profileOf":"Grenade launcher","keywords":["BLAST"],"range":"24\"","A":"D3","BS":"3+","S":4,"AP":0,"D":1,"maxModels":1},
        {"name":"Grenade launcher - krak","profileOf":"Grenade launcher","range":"24\"","A":1,"BS":"3+","S":9,"AP":-2,"D":"D3","maxModels":1}
      ],
      "melee_weapons":[
        {"name":"Chainsword","range":"Melee","A":5,"WS":"3+","S":4,"AP":-1,"D":1,"maxModels":1},
        {"name":"Close-combat weapon","range":"Melee","A":3,"WS":"3+","S":4,"AP":0,"D":1}
      ],
      "defaultCount":10},
    {"name":"Vanguard Veteran Squad with Jump Packs","points":105,"source":"BSData 11ª (auditoria 28/09/2026)","verifiedAt":"2026-09-28","pointsSource":"MFM v1.4, consultado 2026-09-28","pointsTiers":[{"upTo":2,"bySize":{"5":105,"10":210}},{"from":3,"bySize":{"5":115,"10":220}}],"keywords":["INFANTRY","JUMP PACK"],
      "lethalHitsOnCharge":"Vanguard Assault: melee weapons gain LETHAL HITS in turn this unit made a charge move",
      "stats":{"M":"12\"","T":4,"SV":"3+","W":2,"LD":"6+","OC":1},
      "ranged_weapons":[
        {"name":"Heavy bolt pistol","keywords":["CLOSE-QUARTERS"],"range":"18\"","A":1,"BS":"3+","S":4,"AP":-1,"D":1,"maxModels":4},
        {"name":"Plasma pistol - standard","profileOf":"Plasma pistol","keywords":["CLOSE-QUARTERS"],"range":"12\"","A":1,"BS":"3+","S":7,"AP":-2,"D":1,"maxModels":1},
        {"name":"Plasma pistol - supercharge","profileOf":"Plasma pistol","keywords":["CLOSE-QUARTERS","HAZARDOUS"],"range":"12\"","A":1,"BS":"3+","S":8,"AP":-3,"D":2,"maxModels":1}
      ],
      "melee_weapons":[{"name":"Master-crafted power weapon","range":"Melee","A":3,"WS":"3+","S":5,"AP":-2,"D":2}],
      "defaultCount":5},
    {"name":"Eradicator Squad with Heavy Bolters","points":80,"source":"Faction Pack Space Marines v1.2 (11ª) | Wahapedia 11ª","verifiedAt":"2026-09-28","pointsSource":"MFM v1.4, consultado 2026-09-28","pointsBySize":{"3":80},"keywords":["INFANTRY","IMPERIUM","GRAVIS"],
      "abilities":["Overlapping Detonations: ao ser selecionada para disparar, escolhe 1 unidade inimiga visível que NÃO seja MONSTER/VEHICLE; os heavy bolters que a atacarem têm [BLAST 1]"],
      "conditionalBlastVsMonsterVehicle":{"weapon":"Heavy bolter","value":1},
      "stats":{"M":"5\"","T":6,"SV":"3+","W":3,"LD":"6+","OC":1},
      "ranged_weapons":[
        {"name":"Bolt pistol","keywords":["CLOSE-QUARTERS"],"range":"12\"","A":1,"BS":"3+","S":4,"AP":0,"D":1},
        {"name":"Heavy bolter","keywords":["HEAVY","SUSTAINED HITS 1"],"range":"36\"","A":3,"BS":"3+","S":5,"AP":-1,"D":2}
      ],
      "melee_weapons":[{"name":"Close-combat weapon","range":"Melee","A":3,"WS":"3+","S":4,"AP":0,"D":1}],
      "defaultCount":3},
    {"name":"Land Speeder","points":105,"source":"BSData 11ª (auditoria 28/09/2026)","verifiedAt":"2026-09-28","pointsSource":"MFM v1.4, consultado 2026-09-28","keywords":["VEHICLE"],"stats":{"M":"14\"","T":8,"SV":"3+","W":9,"LD":"6+","OC":3},
      "ranged_weapons":[
        {"name":"Heavy Flamer","keywords":["TORRENT","IGNORES COVER"],"range":"12\"","A":"D6","BS":"N/A","S":5,"AP":-1,"D":1},
        {"name":"Multi-melta","keywords":["MELTA 2"],"range":"18\"","A":2,"BS":"3+","S":9,"AP":-4,"D":"D6"},
        {"name":"Onslaught gatling cannon","keywords":["DEVASTATING WOUNDS"],"range":"24\"","A":8,"BS":"3+","S":5,"AP":0,"D":1},
        {"name":"Stormfury missile launcher","range":"48\"","A":1,"BS":"3+","S":12,"AP":-3,"D":"D6+1"}
      ],
      "melee_weapons":[{"name":"Close-combat weapon","range":"Melee","A":4,"WS":"3+","S":4,"AP":0,"D":1}],
      "abilities":["Purgation Run: no Shooting phase, depois de disparar, pode fazer um Normal move de até D6\"; se o fizer, até ao fim do turno não pode declarar charge (só informativo; texto do BSData 11ª)"],
      "defaultCount":1}
  ],
  orks: [
    {"name":"Warboss","points":100,"source":"Faction Pack Orks (11ª) | Wahapedia 11ª | BSData 11ª","verifiedAt":"2026-09-28","pointsSource":"MFM v1.4, consultado 2026-09-28","keywords":["INFANTRY","CHARACTER"],"stats":{"M":"6\"","T":6,"SV":"4+","InvSV":"5+","W":6,"LD":"6+","OC":1},
      "abilities":[
        "Might Is Right: se a unidade fez charge move este turno, os ataques melee DESTE modelo têm +3 Attacks e +2 Strength",
        "Boss' Ammo Runt: 1x por batalha por unidade, ao ser selecionada para disparar, os ataques ranged deste modelo têm +1 ao hit roll"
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
    {"name":"Bigboss","points":50,"source":"BSData 11ª (auditoria 28/09/2026)","verifiedAt":"2026-09-28","pointsSource":"MFM v1.4, consultado 2026-09-28","keywords":["INFANTRY","CHARACTER"],"stats":{"M":"6\"","T":5,"SV":"4+","W":5,"LD":"7+","OC":1},
      "abilities":["Sumfin' to Prove: os ataques melee da unidade têm +1 ao hit roll (permanente)"],
      "meleeHitBonus":1,
      "ranged_weapons":[{"name":"Slugga","keywords":["CLOSE-QUARTERS","LETHAL HITS"],"lethalHitsExceptTargets":["MONSTER","VEHICLE"],"range":"12\"","A":1,"BS":"5+","S":4,"AP":0,"D":1}],
      "melee_weapons":[{"name":"Big Choppa","keywords":["PRECISION"],"range":"Melee","A":5,"WS":"3+","S":7,"AP":-2,"D":2}],
      "defaultCount":1, "support_for":["Boyz"]},
    {"name":"Bannernob","points":35,"source":"BSData 11ª (auditoria 28/09/2026)","verifiedAt":"2026-09-28","pointsSource":"MFM v1.4, consultado 2026-09-28","keywords":["INFANTRY","CHARACTER"],
      "abilities":["Waaagh! Banner: +1 aos charge rolls (só informativo)"],
      "stats":{"M":"6\"","T":5,"SV":"4+","W":4,"LD":"7+","OC":3},
      "ranged_weapons":[{"name":"Shoota","keywords":["LETHAL HITS","RAPID FIRE 1"],"lethalHitsExceptTargets":["MONSTER","VEHICLE"],"range":"18\"","A":2,"BS":"5+","S":4,"AP":0,"D":1}],
      "melee_weapons":[{"name":"Kustom Choppa","range":"Melee","A":4,"WS":"3+","S":5,"AP":-2,"D":2}],
      "defaultCount":1, "support_for":["Boyz"]},
    {"name":"Painboy","points":45,"source":"Wahapedia 11ª | BSData 11ª","verifiedAt":"2026-09-28","pointsSource":"MFM v1.4, consultado 2026-09-28","keywords":["INFANTRY","CHARACTER"],
      "abilities":["Crude Surgery: no Command phase, a unidade cura 3 wounds (só informativo)",
        "Catch Dat Red Bit: 1x por batalha por unidade, ao usar Crude Surgery soma D3 às wounds curadas (só informativo; texto do BSData 11ª)"],
      "stats":{"M":"6\"","T":5,"SV":"5+","W":3,"LD":"7+","OC":1},
      "ranged_weapons":[],
      "melee_weapons":[
        {"name":"Dok's Toolz","range":"Melee","A":3,"WS":"3+","S":10,"AP":-2,"D":2},
        {"name":"'Urty syringe","keywords":["ANTI-INFANTRY 4+","DEVASTATING WOUNDS","EXTRA ATTACKS"],"devastatingWoundsOnlyTargets":["INFANTRY"],"range":"Melee","A":1,"WS":"3+","S":2,"AP":0,"D":"D6"}
      ],
      "defaultCount":1, "support_for":["Boyz"]},
    {"name":"Weirdboy","points":65,"source":"BSData 11ª (auditoria 28/09/2026)","verifiedAt":"2026-09-28","pointsSource":"MFM v1.4, consultado 2026-09-28","keywords":["INFANTRY","CHARACTER","PSYKER"],"stats":{"M":"6\"","T":5,"SV":"5+","W":4,"LD":"7+","OC":1},
      "ranged_weapons":[{"name":"Power Vomit","keywords":["BLAST 1","HAZARDOUS","PSYCHIC","TORRENT"],"range":"12\"","A":3,"BS":"N/A","S":5,"AP":-3,"D":2}],
      "melee_weapons":[{"name":"Copper Staff","keywords":["PSYCHIC"],"range":"Melee","A":3,"WS":"3+","S":8,"AP":-1,"D":2}],
      "defaultCount":1, "support_for":["Boyz"]},
    {"name":"Boyz","points":90,"source":"BSData 11ª (auditoria 28/09/2026)","verifiedAt":"2026-09-28","pointsSource":"MFM v1.4, consultado 2026-09-28","pointsTiers":[{"upTo":3,"bySize":{"10":90,"20":180}},{"from":4,"bySize":{"10":100,"20":190}}],"keywords":["INFANTRY"],
      "abilities":["Ammo Runts: 1x por batalha, ao ser selecionada para disparar, os ataques ranged da unidade têm +1 ao hit roll",
        "Tide of Muscle: se a unidade fez charge move este turno, as armas melee da unidade têm LETHAL HITS"],
      "lethalHitsOnCharge":"Tide of Muscle: melee weapons gain LETHAL HITS in turn this unit made a charge move",
      "onceAbilities":[
        {"text":"Ammo Runts: ao ser selecionada para disparar, os ataques ranged da unidade têm +1 ao hit roll.","scope":"battle","kind":"shooting","effect":"hitRollBonusRanged","value":1,"applies":"unit"}
      ],
      "multiProfile":[
        {"key":"boss_nob","label":"Boss Nob","stats":{"M":"6\"","T":5,"SV":"5+","W":3,"LD":"7+","OC":2},"count":1},
        {"key":"boyz","label":"Boyz","stats":{"M":"6\"","T":5,"SV":"5+","W":1,"LD":"7+","OC":2},"count":9}
      ],
      "ranged_weapons":[
        {"name":"Slugga","keywords":["CLOSE-QUARTERS","LETHAL HITS"],"lethalHitsExceptTargets":["MONSTER","VEHICLE"],"range":"12\"","A":1,"BS":"5+","S":4,"AP":0,"D":1},
        {"name":"Shoota","keywords":["LETHAL HITS","RAPID FIRE 1"],"lethalHitsExceptTargets":["MONSTER","VEHICLE"],"range":"18\"","A":2,"BS":"5+","S":4,"AP":0,"D":1},
        {"name":"Big Shoota","keywords":["LETHAL HITS","RAPID FIRE 2"],"lethalHitsExceptTargets":["MONSTER","VEHICLE"],"range":"36\"","A":3,"BS":"5+","S":4,"AP":0,"D":1},
        {"name":"Rokkit Launcha - Busta","profileOf":"Rokkit Launcha","range":"24\"","A":2,"BS":"5+","S":10,"AP":-2,"D":3},
        {"name":"Rokkit Launcha - Blasta","profileOf":"Rokkit Launcha","keywords":["BLAST 2"],"range":"24\"","A":2,"BS":"5+","S":4,"AP":0,"D":1},
        {"name":"Burna","keywords":["BLAST 1","TORRENT"],"range":"12\"","A":3,"BS":"N/A","S":4,"AP":0,"D":1}
      ],
      "melee_weapons":[
        {"name":"Choppa","range":"Melee","A":3,"WS":"3+","S":5,"AP":-1,"D":1},
        {"name":"Big choppa","keywords":["CLEAVE 2"],"range":"Melee","A":4,"WS":"3+","S":7,"AP":-1,"D":2}
      ]},
    {"name":"Gretchin","points":45,"source":"BSData 11ª (auditoria 28/09/2026)","verifiedAt":"2026-09-28","pointsSource":"MFM v1.4, consultado 2026-09-28","pointsBySize":{"10":45,"20":80},"keywords":["INFANTRY"],"stats":{"M":"6\"","T":2,"SV":"6+","W":1,"LD":"8+","OC":1},
      "abilities":["Thievin' Scavengers (só informativo — texto exato por acrescentar a partir do datasheet)"],
      "ranged_weapons":[{"name":"Grot Blasta","keywords":["CLOSE-QUARTERS"],"range":"12\"","A":1,"BS":"4+","S":3,"AP":0,"D":1}],
      "melee_weapons":[{"name":"Scavenged Shivs","range":"Melee","A":1,"WS":"5+","S":2,"AP":0,"D":1}],
      "defaultCount":10},
    {"name":"Wartrakks","points":70,"source":"BSData 11ª (auditoria 28/09/2026)","verifiedAt":"2026-09-28","pointsSource":"MFM v1.4, consultado 2026-09-28","pointsBySize":{"1":70,"2":130},"keywords":["VEHICLE"],"stats":{"M":"12\"","T":6,"SV":"4+","InvSV":"6+","W":7,"LD":"7+","OC":3},
      "ranged_weapons":[
        {"name":"Kustom Shoota","keywords":["LETHAL HITS","RAPID FIRE 2"],"lethalHitsExceptTargets":["MONSTER","VEHICLE"],"range":"18\"","A":4,"BS":"5+","S":4,"AP":0,"D":1},
        {"name":"Multi-busta Launcha","range":"24\"","A":"D3+3","BS":"5+","S":10,"AP":-2,"D":3}
      ],
      "melee_weapons":[{"name":"Kustom Choppa","range":"Melee","A":4,"WS":"3+","S":5,"AP":-2,"D":2}],
      "defaultCount":1},
    {"name":"Big Mek Dakkarig","points":135,"source":"BSData 11ª (auditoria 28/09/2026)","verifiedAt":"2026-09-28","pointsSource":"MFM v1.4, consultado 2026-09-28","pointsTiers":[{"upTo":2,"bySize":{"1":135}},{"from":3,"bySize":{"1":145}}],"keywords":["VEHICLE","CHARACTER"],"stats":{"M":"8\"","T":8,"SV":"3+","InvSV":"5+","W":11,"LD":"7+","OC":3},
      "abilities":["Blitz Dem Gitz!: o Blitzkannon tem +6 Attacks contra alvos que NÃO sejam MONSTER/VEHICLE",
        "Even More Dakka (\"riled up\" → SUSTAINED HITS 1 — mecânica de facção Orks, só lembrete de texto)"],
      "attacksBonusVsNonMV":{"weapon":"Blitzkannon","attacks":6},
      "ranged_weapons":[
        {"name":"Blitzkannon","keywords":["IGNORES COVER","LETHAL HITS"],"lethalHitsExceptTargets":["MONSTER","VEHICLE"],"range":"24\"","A":8,"BS":"4+","S":7,"AP":-2,"D":2},
        {"name":"Multi-busta Launcha","keywords":["IGNORES COVER","LETHAL HITS"],"range":"24\"","A":6,"BS":"5+","S":10,"AP":-2,"D":3}
      ],
      "melee_weapons":[{"name":"Stompy Feet","range":"Melee","A":4,"WS":"3+","S":6,"AP":-1,"D":1}],
      "defaultCount":1}
  ],
  // Tyranids — adicionados via pedido do utilizador (fonte: wahapedia.ru,
  // cruzado com o Faction Pack oficial v1.2 em Psychophage/Termagants).
  // "keywords" (tipo de unidade: INFANTRY/MONSTER/CHARACTER) não vinha no
  // texto colado pelo utilizador — preenchido aqui a partir de conhecimento
  // geral das datasheets (classificação factual, não uma regra/ability),
  // só para o ANTI-X continuar a funcionar; convém confirmar/corrigir.
  tyranids: [
    {"name":"Winged Tyranid Prime","points":65,"source":"BSData 11ª (auditoria 28/09/2026)","verifiedAt":"2026-09-28","pointsSource":"MFM v1.4, consultado 2026-09-28","keywords":["INFANTRY","CHARACTER","FLY","GREAT DEVOURER","SYNAPSE","VANGUARD INVADER"],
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
    {"name":"Neurotyrant","points":130,"source":"BSData 11ª (auditoria 28/09/2026)","verifiedAt":"2026-09-28","pointsSource":"MFM v1.4, consultado 2026-09-28","keywords":["MONSTER","CHARACTER","PSYKER"],
      "stats":{"M":"6\"","T":8,"SV":"4+","InvSV":"4+","W":9,"LD":"7+","OC":3},
      "ranged_weapons":[{"name":"Psychic scream","keywords":["IGNORES COVER","PSYCHIC","TORRENT"],"range":"18\"","A":"2D6","BS":"N/A","S":5,"AP":-1,"D":2}],
      "melee_weapons":[{"name":"Neurotyrant claws and lashes","range":"Melee","A":6,"WS":"3+","S":5,"AP":0,"D":1}],
      "abilities":[
        "Core: Leader",
        "Faction: Synapse, Shadow in the Warp",
        "Node Lash: enquanto lidera uma unidade, +1 ao hit roll dessa unidade; se o alvo estiver Battle-shocked, +1 ao wound roll também",
        "Psychic Terror: reduz em 1 o teste de Battleshock que os inimigos fazem quando se ativa Shadow in the Warp",
        "Neuroloids: na Command Phase, até 2 unidades amigas a 18\" ficam sempre dentro do alcance de Synapse até à próxima Command Phase"
      ],
      "nodeLash": {"hit": 1, "woundVsBattleshocked": 1},
      "leadingOnly": ["nodeLash"],
      "leader_for":["Neurogaunts"],
      "defaultCount":1},
    {"name":"Screamer-Killer","points":125,"source":"BSData 11ª (auditoria 28/09/2026)","verifiedAt":"2026-09-28","pointsSource":"MFM v1.4, consultado 2026-09-28","pointsTiers":[{"upTo":2,"bySize":{"1":125}},{"from":3,"bySize":{"1":135}}],"keywords":["MONSTER"],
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
    {"name":"Psychophage","points":110,"source":"Wahapedia 11ª + errata","verifiedAt":"2026-09-28","pointsSource":"MFM v1.4, consultado 2026-09-28","keywords":["MONSTER","SMOKE"],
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
    {"name":"Haruspex","points":125,"source":"BSData 11ª (auditoria 28/09/2026)","verifiedAt":"2026-09-28","pointsSource":"MFM v1.4, consultado 2026-09-28","pointsTiers":[{"upTo":2,"bySize":{"1":125}},{"from":3,"bySize":{"1":135}}],"keywords":["MONSTER","HARVESTER"],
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
    {"name":"Exocrine","points":135,"source":"BSData 11ª (auditoria 28/09/2026)","verifiedAt":"2026-09-28","pointsSource":"MFM v1.4, consultado 2026-09-28","pointsTiers":[{"upTo":2,"bySize":{"1":135}},{"from":3,"bySize":{"1":145}}],"keywords":["MONSTER"],
      "stats":{"M":"8\"","T":10,"SV":"3+","W":14,"LD":"8+","OC":4},
      "ranged_weapons":[{"name":"Bio-plasmic cannon","keywords":["BLAST","HEAVY"],"range":"36\"","A":"D6+3","BS":"3+","S":9,"AP":-3,"D":3}],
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
    {"name":"Neurolictor","points":80,"source":"BSData 11ª (auditoria 28/09/2026)","verifiedAt":"2026-09-28","pointsSource":"MFM v1.4, consultado 2026-09-28","pointsTiers":[{"upTo":2,"bySize":{"1":80}},{"from":3,"bySize":{"1":90}}],"keywords":["INFANTRY","VANGUARD INVADER","SYNAPSE"],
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
    {"name":"Gargoyles","points":80,"source":"BSData 11ª (auditoria 28/09/2026)","verifiedAt":"2026-09-28","pointsSource":"MFM v1.4, consultado 2026-09-28","keywords":["INFANTRY","BATTLELINE","FLY","ENDLESS MULTITUDE","VANGUARD INVADER"],
      "stats":{"M":"12\"","T":3,"SV":"6+","W":1,"LD":"8+","OC":2},
      "ranged_weapons":[{"name":"Fleshborer","keywords":["ASSAULT"],"range":"18\"","A":1,"BS":"4+","S":5,"AP":0,"D":1}],
      "melee_weapons":[{"name":"Blinding venom","range":"Melee","A":1,"WS":"4+","S":3,"AP":0,"D":1}],
      "abilities":[
        "Core: Deep Strike",
        "Faction: Synapse",
        "Winged Swarm: no teu Shooting phase, depois desta unidade disparar, se não estiver dentro de Engagement Range de nenhuma unidade inimiga, pode fazer um Normal move de até 6\". Se o fizer, até ao fim do turno esta unidade não é elegível para declarar charge"
      ],
      "wingedSwarm":true,
      "pointsBySize":{"10":80,"20":155},
      "defaultCount":10},
    {"name":"Von Ryan's Leapers","points":55,"source":"BSData 11ª (auditoria 28/09/2026)","verifiedAt":"2026-09-28","pointsSource":"MFM v1.4, consultado 2026-09-28","pointsBySize":{"3":55,"6":105},"keywords":["INFANTRY"],
      "stats":{"M":"10\"","T":5,"SV":"4+","InvSV":"6+","W":3,"LD":"8+","OC":1},
      "ranged_weapons":[],
      "melee_weapons":[{"name":"Leaper's talons","range":"Melee","A":6,"WS":"3+","S":5,"AP":-1,"D":1}],
      "abilities":[
        "Core: Fights First, Infiltrators, Stealth",
        "Faction: Synapse",
        "Pouncing Leap: o stratagem Heroic Intervention custa -1CP quando usado nesta unidade",
        "Stealth (nota): ataques à distância contra esta unidade têm -1 ao hit roll — usar o ajuste manual já existente na app"
      ],
      "stealth":true,
      "defaultCount":3},
    {"name":"Termagants","points":110,"source":"BSData 11ª (auditoria 28/09/2026)","verifiedAt":"2026-09-28","pointsSource":"MFM v1.4, consultado 2026-09-28","pointsBySize":{"10":60,"20":110},"keywords":["INFANTRY"],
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
    {"name":"Ripper Swarms","points":40,"source":"BSData 11ª (auditoria 28/09/2026)","verifiedAt":"2026-09-28","pointsSource":"MFM v1.4, consultado 2026-09-28","pointsBySize":{"1":30,"2":40,"3":50},"keywords":["SWARM"],
      "stats":{"M":"6\"","T":2,"SV":"6+","W":4,"LD":"8+","OC":0},
      "ranged_weapons":[{"name":"Spinemaws","keywords":["PISTOL"],"range":"6\"","A":4,"BS":"5+","S":3,"AP":0,"D":1,"wargear_note":"opcional, qualquer modelo"}],
      "melee_weapons":[{"name":"Chitinous claws and teeth","keywords":["SUSTAINED HITS 1"],"range":"Melee","A":6,"WS":"5+","S":2,"AP":0,"D":1}],
      "abilities":[
        "Core: Deep Strike",
        "Faction: Synapse",
        "Chitinous Horrors: enquanto um inimigo estiver em Engagement Range desta unidade, o OC desse inimigo fica reduzido a metade"
      ],
      "defaultCount":2},
    {"name":"Neurogaunts","points":45,"source":"BSData 11ª (auditoria 28/09/2026)","verifiedAt":"2026-09-28","pointsSource":"MFM v1.4, consultado 2026-09-28","pointsBySize":{"11":45,"22":90},"keywords":["INFANTRY"],
      "stats":{"M":"6\"","T":3,"SV":"6+","W":1,"LD":"8+","OC":1},
      "ranged_weapons":[],
      "melee_weapons":[{"name":"Chitinous claws and teeth","range":"Melee","A":1,"WS":"4+","S":3,"AP":0,"D":1}],
      "abilities":[
        "Faction: Synapse",
        "Neurocytes: dentro do alcance de Synapse de outra unidade Tyranid (exceto outros Neurogaunts), esta unidade ganha a keyword Synapse",
        "Composição: 11 modelos (inclui 1 Neurogaunt Nodebeast)"
      ],
      "defaultCount":11},
    {"name":"Barbgaunts","points":55,"source":"BSData 11ª (auditoria 28/09/2026)","verifiedAt":"2026-09-28","pointsSource":"MFM v1.4, consultado 2026-09-28","pointsBySize":{"5":55,"10":110},"keywords":["INFANTRY"],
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
