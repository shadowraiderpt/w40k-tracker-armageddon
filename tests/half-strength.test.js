// 08.03: testa battle-shock quem está a metade da força ou menos. Numa unidade
// de 1 só modelo contam as wounds (exemplo do livro: VEHICLE W11 com 3 wounds).
const { test, setFile, assertEqual, run } = require("./tiny-test");
const { loadApp, addFullUnit } = require("./helpers");
setFile("half-strength.test.js");
[["Land Speeder", 9, false], ["Land Speeder", 5, false], ["Land Speeder", 4, true], ["Big Mek Dakkarig", 3, true]].forEach(([n, w, exp]) =>
  test(n + " com " + w + " wounds: " + (exp ? "testa" : "não testa"), () => {
    const win = loadApp(); const u = addFullUnit(win, "playerA", n);
    u.groups[0].woundsRemainingOnCurrent = w;
    assertEqual(win.needsBattleshockTest(u), exp);
  }));
[[6, false], [5, true], [0, false]].forEach(([live, exp]) =>
  test("Termagants com " + live + "/10 vivos: " + (exp ? "testa" : "não testa"), () => {
    const win = loadApp(); const u = addFullUnit(win, "playerA", "Termagants", { count: 10 });
    u.groups[0].liveCount = live;
    assertEqual(win.needsBattleshockTest(u), exp);
  }));
run();
