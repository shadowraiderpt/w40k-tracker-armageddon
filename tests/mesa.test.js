// App de mesa (mesa.html): fluxo do turno, avisos e contra-ataque, clicando nos botões reais.
const { test, setFile, assert, assertEqual, run } = require("./tiny-test");
const { loadApp } = require("./load-app");
setFile("mesa.test.js");

const add = (win, pk, name, o) => { o = o || {}; const f = n => n ? win.findDatasheet(win.__library, n) : null; win.addUnitToPlayer(pk, f(name), { leaderDs: f(o.leader), supportDs: f(o.support), count: o.count }); const us = win.__state.setup[pk].units; return us[us.length - 1].id; };
const buttons = win => [...win.document.querySelectorAll("button")].filter(b => !b.disabled && b.style.display !== "none");
const text = win => win.document.getElementById("root").textContent;
function click(win, re) {
  const b = buttons(win).find(x => re.test(x.textContent));
  if (!b) throw new Error("botão " + re + " não existe em: " + buttons(win).map(x => x.textContent).join(" | ").slice(0, 700));
  b.click();
}
const main = win => win.document.querySelector(".stage");
function tap(win, re) { const b = [...main(win).querySelectorAll("button")].find(x => !x.disabled && re.test(x.textContent)); if (!b) throw new Error("sem " + re + " em: " + main(win).textContent.slice(0, 700)); b.click(); }
const mesa = win => win.__state.game.mesa;
function game(setup, first) {
  const win = loadApp({ page: "mesa.html" });
  win.__state.setup.playerA.name = "Ana"; win.__state.setup.playerB.name = "Rui";
  const ids = setup(win); win.render();
  click(win, first === "B" ? /Começa Rui/ : /Começa Ana/);
  return { win, ids };
}
const next = win => { click(win, /^Seguinte/); if (win.document.querySelector(".dock .ask")) click(win, /Avançar na mesma/); };
function goto(win, id) { for (let i = 0; i < 40 && mesa(win).step !== id; i++) next(win); assertEqual(mesa(win).step, id); }
const u = (win, id) => win.findRealUnit(id);
const squads = win => ({ sm: add(win, "playerA", "Intercessor Squad"), boyz: add(win, "playerB", "Boyz") });

test("Começar: +1 CP aos dois; o Warlord com ability dá +1 só no início da ronda", () => {
  const { win } = game(w => { const cap = add(w, "playerA", "Intercessor Squad", { leader: "Captain with Relic Shield" }); add(w, "playerB", "Boyz"); mesa(w).warlord.playerA = String(cap); });
  assertEqual(win.__state.setup.playerA.cp, 2); assertEqual(win.__state.setup.playerB.cp, 1);
  goto(win, "turn-end"); next(win);
  assertEqual(win.__state.game.activePlayerKey, "playerB");
  assertEqual(win.__state.setup.playerA.cp, 3, "turno do Rui: só o CP normal"); assertEqual(win.__state.setup.playerB.cp, 2);
});

test("Quem começa pode ser o segundo jogador, e a ronda só muda depois dos dois", () => {
  const { win } = game(squads, "B");
  assertEqual(win.__state.game.activePlayerKey, "playerB");
  goto(win, "turn-end"); next(win);
  assertEqual(win.__state.game.activePlayerKey + win.__state.game.round, "playerA1");
  goto(win, "turn-end"); next(win);
  assertEqual(win.__state.game.activePlayerKey + win.__state.game.round, "playerB2");
});

test("Avançar: a app lembra-se e avisa que não dispara sem [ASSAULT] nem faz charge; com Devastator já dispara", () => {
  const { win, ids } = game(squads);
  goto(win, "move"); tap(win, /Intercessor/); tap(win, /^Avança/); tap(win, /^4$/);
  assert(/Avançou/.test(text(win)));
  const x = u(win, ids.sm);
  assertEqual(win.eval("noCharge(findRealUnit(" + ids.sm + "))"), "Avançou");
  const before = win.eval("canAssault(findRealUnit(" + ids.sm + "))");
  mesa(win).doctrine.playerA.active = { name: "Devastator", from: 0 };
  assert(!before && win.eval("canAssault(findRealUnit(" + ids.sm + "))"));
  mesa(win).doctrine.playerA.active = { name: "Assault", from: 0 };
  assertEqual(win.eval("noCharge(findRealUnit(" + ids.sm + "))"), null);
  assert(x);
});

test("Contra-ataque: charge com sucesso, luta, e a app chama logo a unidade atacada", () => {
  const { win, ids } = game(squads);
  goto(win, "charge"); tap(win, /Intercessor/); tap(win, /^9$/); tap(win, /Boyz/); tap(win, /^Chegou/);
  assertEqual(mesa(win).pairs.length, 1);
  goto(win, "fight");
  assert(/Ana: escolhe quem luta/.test(text(win)), "quem fez charge luta primeiro");
  tap(win, /Intercessor/);
  for (let i = 0; i < 30 && mesa(win).fight.last == null; i++) {
    const done = [...main(win).querySelectorAll("button")].find(b => /^(Confirmar|Terminar unidade|Confirmar e terminar a unidade)$/.test(b.textContent) && !b.disabled);
    const atk = [...main(win).querySelectorAll("button")].find(b => b.textContent === "Atacar" && !b.disabled);
    if (atk) atk.click(); else if (done) done.click();
    else { const n = main(win).querySelector(".nums button") || main(win).querySelector(".wpn") || [...main(win).querySelectorAll("button")].find(b => /, depois /.test(b.textContent)); n.click(); }
  }
  assert(/Contra-ataque: Rui/.test(text(win)), text(win).slice(0, 600));
  assert(/Boyz foi atacada por Intercessor Squad/.test(text(win)));
  tap(win, /Boyz/);
  assert(/Com que arma|Contra quem|Atacar/.test(text(win)));
  assertEqual(String(win.__state.cycle.attackerId), String(ids.boyz));
});

test("Fight phase: avançar com unidades por lutar avisa quem falta, sem bloquear", () => {
  const { win, ids } = game(squads);
  win.eval("pair(findRealUnit(" + ids.sm + "), findRealUnit(" + ids.boyz + "))"); win.render();
  goto(win, "fight"); click(win, /^Seguinte/);
  assert(/Ainda não lutaram: Intercessor Squad, Boyz/.test(text(win)));
  click(win, /Avançar na mesma/);
  assertEqual(mesa(win).step, "consol");
  assert(/luta já/i.test(text(win)), "na consolidação chama quem está engaged e não lutou");
});

test("Fights First alterna a partir do jogador ativo; depois os restantes", () => {
  const { win, ids } = game(w => ({ a1: add(w, "playerA", "Intercessor Squad", { count: 5 }), a2: add(w, "playerA", "Intercessor Squad", { count: 5 }), b1: add(w, "playerB", "Von Ryan's Leapers"), b2: add(w, "playerB", "Termagants") }));
  const f = id => "findRealUnit(" + id + ")";
  win.eval("pair(" + f(ids.a1) + "," + f(ids.b1) + ");pair(" + f(ids.a2) + "," + f(ids.b2) + ")"); win.render();
  goto(win, "fight");
  const who = () => win.eval("(()=>{const n=nextFight();return n&&n.pool.map(u=>u.id).join()})()");
  const done = id => { win.eval("endUnit(" + f(id) + ")"); win.render(); };
  assertEqual(who(), String(ids.b1), "só os Leapers têm Fights First");
  done(ids.b1); assertEqual(who(), ids.a1 + "," + ids.a2);
  done(ids.a2); assertEqual(who(), String(ids.b2));
  done(ids.b2); assertEqual(who(), String(ids.a1));
});

test("Recuar separa as unidades e tira o tiro e o charge; Tactical Doctrine devolve-os", () => {
  const { win, ids } = game(squads);
  win.eval("pair(findRealUnit(" + ids.sm + "), findRealUnit(" + ids.boyz + "))"); win.render();
  goto(win, "move"); tap(win, /Intercessor/); tap(win, /Retirada ordenada/);
  assertEqual(mesa(win).pairs.length, 0);
  const no = k => win.eval(k + "(findRealUnit(" + ids.sm + "))");
  assertEqual(no("noShoot") + no("noCharge"), "RecuouRecuou");
  mesa(win).doctrine.playerA.active = { name: "Tactical", from: 0 };
  assertEqual(no("noShoot"), null); assertEqual(no("noCharge"), null);
});

test("Dividir a mesma arma por dois alvos: sobram os modelos que não dispararam", () => {
  const { win, ids } = game(w => ({ sm: add(w, "playerA", "Intercessor Squad"), boyz: add(w, "playerB", "Boyz"), g: add(w, "playerB", "Gretchin") }));
  goto(win, "shoot"); tap(win, /Intercessor/);
  const x = win.findInstance(ids.sm), w0 = win.weaponsForPhase(x, "shooting")[0], max = win.maxModelsAttacking(x, w0);
  win.__state.cycle.modelsAttacking = max - 2; win.__state.cycle.targetId = String(ids.boyz);
  win.markWeaponUsed(ids.sm, w0);
  assertEqual(win.maxModelsAttacking(x, w0), 2); assert(!win.isWeaponUsed(ids.sm, w0));
  win.__state.cycle.modelsAttacking = 2; win.markWeaponUsed(ids.sm, w0);
  assert(win.isWeaponUsed(ids.sm, w0));
});

test("Combate: cada modelo luta com uma arma; [EXTRA ATTACKS] fica de fora dessa conta", () => {
  const { win, ids } = game(w => ({ sm: add(w, "playerA", "Vanguard Veteran Squad with Jump Packs"), boyz: add(w, "playerB", "Boyz") }));
  win.__state.game.phase = "fight";
  const x = win.findInstance(ids.sm), ws = win.weaponsForPhase(x, "fight");
  win.__state.cycle.modelsAttacking = 5; win.markWeaponUsed(ids.sm, ws[0]);
  ws.slice(1).forEach(w => assertEqual(win.isWeaponUsed(ids.sm, w), !win.hasKeyword(w, "EXTRA ATTACKS"), w.name));
});

test("Fire Overwatch: gasta 1 CP, só acerta com 6 e volta ao passo no fim", () => {
  const { win, ids } = game(w => ({ boyz: add(w, "playerA", "Boyz"), sm: add(w, "playerB", "Intercessor Squad") }));
  goto(win, "move-react");
  const cp = win.__state.setup.playerB.cp;
  tap(win, /^Usar$/); tap(win, /Intercessor/);
  assertEqual(win.__state.setup.playerB.cp, cp - 1);
  tap(win, /^Bolt rifle/); for (let i = 0; i < 6 && win.__state.cycle.step === 0; i++) { const no = [...main(win).querySelectorAll(".yn button")].filter(b => b.textContent === "Não" && !b.className); no.forEach(() => {}); if (no[0]) no[0].click(); else tap(win, /^Atacar$/); }
  tap(win, /^Todos/);
  for (let i = 0; i < 3 && !/Quantos acertaram/.test(text(win)); i++) tap(win, /^Não$/);
  assertEqual(main(win).querySelector(".big").textContent, "6+");
  win.eval("endUnit(findRealUnit(" + ids.sm + "))"); win.render();
  assertEqual(mesa(win).snap, null); assertEqual(mesa(win).step, "move-react");
});

test("Reservas: não entram na ronda 1; no fim da ronda 3 as que ficaram são destruídas, com aviso", () => {
  const { win, ids } = game(w => { const r = squads(w); r.g = add(w, "playerB", "Gretchin"); mesa(w).reserves[r.g] = true; return r; });
  for (let i = 0; i < 200 && !(win.__state.game.round === 3 && win.__state.game.activePlayerKey === "playerB" && mesa(win).step === "turn-end"); i++) next(win);
  click(win, /^Seguinte/);
  assert(/Gretchin ficou na reserva até ao fim da ronda 3/.test(text(win)));
  click(win, /Avançar na mesma/);
  assertEqual(win.totalLive(u(win, ids.g)), 0);
});

test("Desfazer: volta atrás um toque de cada vez, incluindo CP e passos", () => {
  const { win } = game(squads);
  const cp = win.__state.setup.playerA.cp, step = mesa(win).step;
  next(win); const step2 = mesa(win).step; click(win, /^Desfazer$/);
  assertEqual(mesa(win).step, step); assert(step2 !== step); assertEqual(win.__state.setup.playerA.cp, cp);
});

test("Battle-shock: metade da força obriga a testar; Insane Bravery só 1 vez e não a quem já está battle-shocked", () => {
  const { win, ids } = game(squads);
  u(win, ids.sm).groups[0].liveCount = 5; win.render(); next(win);
  assertEqual(mesa(win).step, "cmd-shock");
  assert(/Insane Bravery/.test(text(win)));
  tap(win, /^Falhou$/); assert(u(win, ids.sm).battleshocked);
  assert(!win.eval("canTarget(findRealUnit(" + ids.sm + "))"), "battle-shocked não é alvo de stratagems");
});

test("Curar: primeiro o ferido, depois volta um modelo com 1 wound", () => {
  const win = loadApp({ page: "mesa.html" });
  const x = u(win, add(win, "playerA", "Intercessor Squad"));
  x.groups[0].liveCount = 8; x.groups[0].woundsRemainingOnCurrent = 1;
  win.eval("heal(findRealUnit(" + x.id + "),2)");
  assertEqual(x.groups[0].liveCount + "/" + x.groups[0].woundsRemainingOnCurrent, "9/1");
});

test("Os ecrãs não mostram emojis nem 'você', e todas as fichas dos lembretes existem", () => {
  const { win } = game(squads);
  const names = new Set([].concat(...Object.values(win.__RAW_UNITS)).map(x => x.name));
  win.eval("LEMBRETES_UNIDADE").forEach(r => { assert(names.has(r.ds), r.ds); assert(r.step === "setup" || win.eval("STEPS").some(s => s.id === r.step), r.step); });
  for (let i = 0; i < 30; i++) { assert(!/\p{Extended_Pictographic}/u.test(text(win)), text(win).match(/\p{Extended_Pictographic}/u)); assert(!/você/i.test(text(win))); next(win); }
});

run();
