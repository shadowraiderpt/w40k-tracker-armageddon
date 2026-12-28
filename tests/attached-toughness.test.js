// Regra 19.02 (Core Rules 11ª, pág. 66): contra uma Attached unit usa-se a T
// mais alta dos BODYGUARDS vivos, mesmo que o leader/support tenha outra. A do
// leader/support só conta quando já não há bodyguards vivos.
const { test, setFile, assert, assertEqual, run } = require("./tiny-test");
const { loadApp, addFullUnit, weaponByName } = require("./helpers");
setFile("attached-toughness.test.js");

function woundText(bodyguard, opts, attackerName, weaponName, prepare) {
  const win = loadApp();
  const D = n => win.findDatasheet(win.__library, n);
  win.addUnitToPlayer("playerB", D(bodyguard), { leaderDs: opts.leader && D(opts.leader), supportDs: opts.support && D(opts.support) });
  const tgt = win.__state.setup.playerB.units[0];
  assert(tgt, "o alvo devia ter sido criado");
  if (prepare) prepare(tgt);
  const atk = addFullUnit(win, "playerA", attackerName);
  win.__state.cycle = win.__emptyCycle();
  Object.assign(win.__state.cycle, { attackerId: atk.id, targetId: tgt.id, weaponIdx: weaponByName(win, atk, "shooting", weaponName), step: 2, hits: 4, modelsAttacking: 1 });
  return win.renderAttackCycle("shooting").querySelector(".threshold-number").textContent;
}
const killBodyguards = u => u.groups.forEach(g => { if (g.key !== "leader" && g.key !== "support") g.liveCount = 0; });
const GATLING = ["Land Speeder", "Onslaught gatling cannon"]; // S5

test("S5 vs Boyz T5 + Warboss T6: usa T5 (4+)", () => {
  assertEqual(woundText("Boyz", { leader: "Warboss" }, ...GATLING), "4+");
});
test("S5 vs Neurogaunts T3 + Neurotyrant T8: usa T3 (3+)", () => {
  assertEqual(woundText("Neurogaunts", { leader: "Neurotyrant" }, ...GATLING), "3+");
});
test("S5 vs Gargoyles T3 + Winged Tyranid Prime T5: usa T3 (3+)", () => {
  assertEqual(woundText("Gargoyles", { leader: "Winged Tyranid Prime" }, ...GATLING), "3+");
});
test("Sem bodyguards vivos, passa a contar a T do líder (Neurotyrant T8: 5+)", () => {
  assertEqual(woundText("Neurogaunts", { leader: "Neurotyrant" }, ...GATLING, killBodyguards), "5+");
});
test("Sem bodyguards vivos, conta a T mais alta entre leader e support (Warboss T6 + Painboy T5: 5+)", () => {
  assertEqual(woundText("Boyz", { leader: "Warboss", support: "Painboy" }, ...GATLING, killBodyguards), "5+");
});

run();
