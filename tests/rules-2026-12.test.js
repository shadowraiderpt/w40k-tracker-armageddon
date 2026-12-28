// Regras e fichas de dezembro de 2026 (codex Space Marines, codex Orks, core rules v1.7).
const { test, setFile, assert, assertEqual, run } = require("./tiny-test");
const { loadApp } = require("./load-app");
const { addFullUnit, findDatasheetByName, setupCycle, addDummyTarget } = require("./helpers");
setFile("rules-2026-12.test.js");
const answer = (win, wrap, v) => { const s = wrap.querySelector("select"); s.value = v; s.dispatchEvent(new win.Event("change")); };
const idxOf = (win, u, phase, name) => win.weaponsForPhase(u, phase).findIndex(w => w.name === name);
function cycle(win, a, name, t, phase, extra) {
  setupCycle(win, Object.assign({ attacker: a, weaponIdx: idxOf(win, a, phase, name), target: t, phaseKey: phase, modelsAttacking: 1, heavyStationary: false }, extra || {}));
  return win.__state.cycle;
}

test("Space Marines: todos T5 (Eradicators T6, Land Speeder T8) e sem as abilities antigas", () => {
  const win = loadApp();
  const T = { "Captain with Relic Shield": 5, "Librarian": 5, "Chaplain with Jump Pack": 5, "Ancient": 5, "Intercessor Squad": 5, "Vanguard Veteran Squad with Jump Packs": 5, "Eradicator Squad with Heavy Bolters": 6, "Land Speeder": 8 };
  Object.keys(T).forEach(n => {
    const ds = findDatasheetByName(win, n);
    assertEqual(ds.stats.T, T[n], n);
    ["hailOfBolts", "exhortationOfRage", "meleeWoundBonus", "lethalHitsOnCharge", "invSvAura", "conditionalBlastVsMonsterVehicle"].forEach(f => assert(ds[f] === undefined, n + " ainda tem " + f));
  });
});

test("Bolter Discipline: pergunta pelo objetivo; Sim = +1 ao acertar, Não = BS normal", () => {
  [["yes", "2+"], ["no", "3+"]].forEach(([v, need]) => {
    const win = loadApp();
    const a = addFullUnit(win, "playerA", "Intercessor Squad"), t = addDummyTarget(win, "playerB");
    const c = cycle(win, a, "Bolt rifle - saturation", t, "shooting");
    c.askHitAnswer = null;
    const wrap = win.renderAttackCycle("shooting");
    assert(/Bolter Discipline/.test(wrap.textContent), "pergunta");
    answer(win, wrap, v);
    assert(new RegExp("Precisas de " + need.replace("+", "\\+") + " para acertar").test(win.renderAttackCycle("shooting").textContent), v + " -> " + need);
  });
});

test("LANCE (Litany of Hate): +1 ao ferir só se fez charge; vale para os Vanguard que o Chaplain lidera", () => {
  [[true, "3+"], [false, "4+"]].forEach(([charged, need]) => {
    const win = loadApp();
    win.addUnitToPlayer("playerA", findDatasheetByName(win, "Vanguard Veteran Squad with Jump Packs"), { leaderDs: findDatasheetByName(win, "Chaplain with Jump Pack") });
    const a = win.__state.setup.playerA.units[0], t = addFullUnit(win, "playerB", "Boyz");
    const c = cycle(win, a, "Master-crafted power weapon", t, "fight", { chargedThisTurn: charged });
    c.hits = 3; c.step = 2;
    const txt = win.renderAttackCycle("fight").textContent;
    assert(txt.includes("Precisas de " + need + " para ferir"), "charge=" + charged + ": " + need);
  });
});

test("Vanguard Assault: +1 Attack por modelo se fez charge", () => {
  const win = loadApp();
  const a = addFullUnit(win, "playerA", "Vanguard Veteran Squad with Jump Packs"), t = addDummyTarget(win, "playerB");
  cycle(win, a, "Master-crafted power weapon", t, "fight", { modelsAttacking: 5, chargedThisTurn: true });
  assert(win.renderAttackCycle("fight").textContent.includes("Lança 20 dados"), "5 × (3+1)");
  cycle(win, a, "Master-crafted power weapon", t, "fight", { modelsAttacking: 5, chargedThisTurn: false });
  assert(win.renderAttackCycle("fight").textContent.includes("Lança 15 dados"), "5 × 3");
});

test("Finest Hour: pergunta ao lutar; Sim = 9 ataques com DEVASTATING WOUNDS e gasta o uso da batalha", () => {
  const win = loadApp();
  win.__state.game.phase = "fight";
  const a = addFullUnit(win, "playerA", "Captain with Relic Shield"), t = addDummyTarget(win, "playerB");
  cycle(win, a, "Master-crafted power weapon", t, "fight");
  const wrap = win.renderAttackCycle("fight");
  assert(/Usar Finest Hour/.test(wrap.textContent), "pergunta");
  answer(win, wrap, "yes");
  assert(win.renderAttackCycle("fight").textContent.includes("Lança 9 dados"), "6+3");
  const c = win.__state.cycle; c.hits = 4; c.wounds = 3; c.step = 3;
  assert(/DEVASTATING WOUNDS/.test(win.renderAttackCycle("fight").textContent), "críticos perguntados");
  win.__state.game.round = 2;
  cycle(win, a, "Master-crafted power weapon", t, "fight");
  assert(!/Usar Finest Hour/.test(win.renderAttackCycle("fight").textContent), "só 1x por batalha");
});

test("BLAST e CLEAVE somam por CADA arma (24.05/24.06): 3 Heavy bolters BLAST 1 vs 10 modelos = 9 + 6", () => {
  const win = loadApp();
  const a = addFullUnit(win, "playerA", "Eradicator Squad with Heavy Bolters"), t = addFullUnit(win, "playerB", "Gretchin");
  const c = cycle(win, a, "Heavy bolter", t, "shooting", { modelsAttacking: 3 });
  c.blastCleaveModels = 10; c.rapidFireHalfRange = false;
  assert(win.renderAttackCycle("shooting").textContent.includes("Lança 15 dados"));
});

test("Onslaught gatling cannon: DEVASTATING WOUNDS não vale contra VEHICLE", () => {
  const win = loadApp();
  const a = addFullUnit(win, "playerA", "Land Speeder");
  const inf = addFullUnit(win, "playerB", "Boyz"), veh = addFullUnit(win, "playerB", "Big Mek Dakkarig");
  [[inf, true], [veh, false]].forEach(([t, on]) => {
    const c = cycle(win, a, "Onslaught gatling cannon", t, "shooting");
    c.hits = 5; c.wounds = 3; c.step = 3; c.allocOrder = t.groups.map(g => g.key);
    assertEqual(/Desses wounds, quantos foram/.test(win.renderAttackCycle("shooting").textContent), on, t.label);
  });
});

test("Synapse: +1 Strength em melee; SYNAPSE sabe sozinho, os outros perguntam, sem SYNAPSE em jogo não pergunta", () => {
  const win = loadApp();
  win.__state.game.phase = "fight";
  const gaunts = addFullUnit(win, "playerA", "Termagants"), t = addFullUnit(win, "playerB", "Boyz");
  cycle(win, gaunts, "Chitinous claws and teeth", t, "fight");
  assert(!/modelo SYNAPSE amigo\?/.test(win.renderAttackCycle("fight").textContent), "sem SYNAPSE em jogo");
  const prime = addFullUnit(win, "playerA", "Winged Tyranid Prime");
  cycle(win, gaunts, "Chitinous claws and teeth", t, "fight");
  const wrap = win.renderAttackCycle("fight");
  assert(/modelo SYNAPSE amigo\?/.test(wrap.textContent), "pergunta");
  answer(win, wrap, "yes");
  const c = win.__state.cycle; c.hits = 1; c.step = 2;
  assert(win.renderAttackCycle("fight").textContent.includes("Strength (S) 4") || /4 vs /.test(win.renderAttackCycle("fight").textContent), "S3 → S4");
  const c2 = cycle(win, prime, "Prime talons", t, "fight"); c2.hits = 1; c2.step = 2;
  assert(win.renderAttackCycle("fight").textContent.includes("SYNAPSE: +1 Strength"), "o Prime tem SYNAPSE");
});

test("Waaagh!: riled up dá InvSv 5+ e SUSTAINED HITS 1 ao Dakkarig, até ao fim do turno seguinte", () => {
  const win = loadApp();
  const g = win.__state.game;
  g.activePlayerKey = "playerB"; g.round = 2;
  const boyz = addFullUnit(win, "playerB", "Boyz"), mek = addFullUnit(win, "playerB", "Big Mek Dakkarig"), sm = addFullUnit(win, "playerA", "Intercessor Squad");
  const w = () => win.conditionalWeaponKeywords(win.findInstance(mek.id), win.weaponsForPhase(mek, "shooting").find(x => x.name === "Blitzkannon"), sm);
  assert(!win.isRiledUp(boyz) && !win.invSvAuraFor(boyz) && !win.hasKeyword(w(), "SUSTAINED HITS"), "antes");
  g.warCry = { playerB: win.turnIndex() };
  assert(win.isRiledUp(boyz) && win.invSvAuraFor(boyz).value === 5 && win.hasKeyword(w(), "SUSTAINED HITS"), "durante");
  assert(!win.isRiledUp(sm), "só Orks");
  g.round = 3; g.activePlayerKey = "playerA";
  assert(win.isRiledUp(boyz), "ainda no turno seguinte do adversário");
  g.activePlayerKey = "playerB";
  assert(!win.isRiledUp(boyz), "acabou");
});

test("Efeitos com duração: Force Dome dá InvSv 4+ à unidade e expira", () => {
  const win = loadApp();
  const u = addFullUnit(win, "playerA", "Intercessor Squad");
  win.addUnitEffect(u, { key: "forceDome", name: "Force Dome", from: 0, until: 2, inv: 4 });
  assertEqual(win.invSvAuraFor(u).value, 4);
  win.__state.game.round = 2;
  assertEqual(win.invSvAuraFor(u), null);
});

test("Quem começa: com o Jogador B primeiro, a ronda só avança depois do turno do A, e recuar desfaz", () => {
  const win = loadApp();
  const g = win.__state.game;
  g.firstPlayerKey = "playerB"; g.activePlayerKey = "playerB";
  for (let i = 0; i < 5; i++) win.advancePhase();
  assertEqual(g.activePlayerKey + g.round, "playerA1");
  for (let i = 0; i < 5; i++) win.advancePhase();
  assertEqual(g.activePlayerKey + g.round, "playerB2");
  win.retreatPhase();
  assertEqual(g.activePlayerKey + g.round + g.phase, "playerA1fight");
});

test("Jogo gravado com fichas antigas: os stats atualizam-se ao carregar, sem ressuscitar dano", () => {
  const win = loadApp();
  const u = addFullUnit(win, "playerA", "Captain with Relic Shield");
  u.groups[0].stats.T = 4; u.groups[0].woundsRemainingOnCurrent = 2;
  win.refreshUnitStats();
  assertEqual(u.groups[0].stats.T, 5); assertEqual(u.groups[0].woundsRemainingOnCurrent, 2);
});

test("Deadly Demise do Weirdboy: dispara quando ele morre, mesmo com Boyz vivos, e só nessa altura", () => {
  const win = loadApp();
  win.addUnitToPlayer("playerB", findDatasheetByName(win, "Boyz"), { supportDs: findDatasheetByName(win, "Weirdboy") });
  const t = win.__state.setup.playerB.units[0], a = addFullUnit(win, "playerA", "Land Speeder");
  const at = dead => {
    const c = cycle(win, a, "Stormfury missile launcher", t, "shooting");
    Object.assign(c, { step: 5, hits: 1, wounds: 1, failedSaves: 1, allocOrder: t.groups.map(g => g.key), deadByGroup: dead, woundsLeftByGroup: {} });
    return /Deadly Demise D3/.test(win.renderAttackCycle("shooting").textContent);
  };
  assert(at({ support: 1 }), "morreu o Weirdboy");
  assert(!at({ boyz: 1 }), "morreu um Boy");
  t.groups.find(g => g.key === "support").liveCount = 0;
  assert(!at({ boyz: 1 }), "o Weirdboy já tinha morrido antes");
});

run();
