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
// Com todas as armas opcionais à mostra, para testar as regras de cada uma.
const gameAll = f => { const g = game(f); g.win.eval("gearCap = () => null"); g.win.render(); return g; };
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
  mesa(win).level = 2; u(win, ids.sm).groups[0].liveCount = 5; win.render(); next(win);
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

const vp = (win, pk) => win.scoreTotalFor(pk);
const until = (win, round, pk, step) => { for (let i = 0; i < 300; i++) { if (win.__state.game.round === round && win.__state.game.activePlayerKey === pk && mesa(win).step === step) return; next(win); } throw new Error("não chegou"); };

test("Take and Hold: 2 VP por ter mais objetivos nas rondas 1 e 2; depois 3 por objetivo e +2 com o de casa", () => {
  const { win } = game(squads);
  until(win, 1, "playerA", "turn-end"); tap(win, /^Sim$/); assertEqual(vp(win, "playerA"), 2);
  until(win, 2, "playerA", "cmd-end"); tap(win, /^3$/); tap(win, /^Sim: 13 VP/); assertEqual(vp(win, "playerA"), 15);
  until(win, 2, "playerA", "turn-end"); tap(win, /^Sim$/); assertEqual(win.eval("kindSum('playerA','pri',2)"), 15);
  until(win, 3, "playerA", "cmd-end"); tap(win, /^2$/); tap(win, /^Não: 6 VP/); assertEqual(win.eval("kindSum('playerA','pri',3)"), 6);
  until(win, 3, "playerA", "turn-end"); assert(!/Take and Hold: Ana/.test(text(win)), "na ronda 3 não há pontos da primária no fim do turno");
  until(win, 4, "playerA", "cmd-end"); tap(win, /^6$/); tap(win, /^Sim: 28 VP/); assertEqual(win.eval("kindSum('playerA','pri',4)"), 15, "máximo de 15 por ronda");
  until(win, 5, "playerA", "turn-end"); tap(win, /^6$/); tap(win, /^Sim: 28 VP/); assertEqual(win.eval("kindSum('playerA','pri')"), 45, "máximo de 45 por jogo");
});

test("Avançar sem marcar o Take and Hold avisa, sem bloquear", () => {
  const { win } = game(squads);
  until(win, 2, "playerA", "cmd-end"); click(win, /^Seguinte/);
  assert(/Falta marcar os pontos do Take and Hold/.test(text(win))); click(win, /Avançar na mesma/); assertEqual(mesa(win).step, "move");
});

test("Secundárias: a app não tira cartas; marca-se a que saiu, e pontuar tira-a da lista", () => {
  const { win } = game(squads);
  assertEqual(mesa(win).cards.playerA.length + mesa(win).cards.playerB.length, 0);
  tap(win, /^No Prisoners$/); assertEqual(mesa(win).cards.playerA.join(), "No Prisoners");
  tap(win, /^No Prisoners$/); assertEqual(mesa(win).cards.playerA.length, 0, "tocar outra vez tira"); tap(win, /^No Prisoners$/);
  until(win, 1, "playerA", "turn-end");
  tap(win, /^2 unidades: 4 VP/); assertEqual(vp(win, "playerA"), 4); assertEqual(mesa(win).cards.playerA.length, 0);
  until(win, 2, "playerA", "cmd-start"); assertEqual(mesa(win).cards.playerA.length, 0);
});

test("Secundárias: uma carta que a app não conhece entra como Outra carta, até duas, e dá os pontos que ela disser", () => {
  const { win } = game(squads);
  tap(win, /^Outra carta$/); tap(win, /^Outra carta \(2\)$/); assertEqual(mesa(win).cards.playerA.length, 2);
  until(win, 1, "playerA", "turn-end"); tap(win, /^3 VP$/);
  assertEqual(vp(win, "playerA"), 3); assertEqual(mesa(win).cards.playerA.length, 1);
});

test("Secundárias, nível 2: deitar fora várias dá 1 CP ao todo; trocar custa 1 CP e deixa marcar a nova; Defend Stronghold pontua no turno do outro", () => {
  const { win } = game(w => { mesa(w).level = 2; return squads(w); });
  tap(win, /^No Prisoners$/); tap(win, /^Assassination$/);
  until(win, 1, "playerA", "turn-end"); const cp = win.__state.setup.playerA.cp;
  tap(win, /^Deitar fora/); tap(win, /^Deitar fora/); assertEqual(win.__state.setup.playerA.cp, cp + 1); assertEqual(mesa(win).cards.playerA.length, 0);
  until(win, 2, "playerA", "cmd-start"); tap(win, /^Assassination$/);
  until(win, 2, "playerA", "cmd-end"); const cp2 = win.__state.setup.playerA.cp;
  tap(win, /^Trocar Assassination/); assertEqual(win.__state.setup.playerA.cp, cp2 - 1); tap(win, /^Defend Stronghold$/);
  assertEqual(mesa(win).cards.playerA.join(), "Defend Stronghold");
  until(win, 2, "playerA", "turn-end"); assertEqual(win.eval("scorable('playerA').length"), 0);
  until(win, 2, "playerB", "turn-end"); assertEqual(win.eval("scorable('playerA').length"), 1);
});

test("Secundárias: há cartas que chegam para as 5 rondas, e o texto do nível diz quais são", () => {
  const win = loadApp({ page: "mesa.html" });
  [1, 2].forEach(l => {
    const cards = win.eval("SECUNDARIAS").filter(c => c.lvl <= l);
    assertEqual(cards.length, 5 * l);
    cards.filter(c => c.lvl === l).forEach(c => assert(win.eval("NIVEIS")[l - 1].text.includes(c.name), c.name));
  });
});

test("Save: pergunta quantos se salvaram e o motor recebe os que falharam, no total e dado a dado", () => {
  const { win, ids } = game(squads); win.__state.cycle.attackerId = ids.sm;
  let got = null;
  const step = (o, extra) => { got = null; const w = win.renderNumberStep(Object.assign({ title: "x", threshold: 6, bigNumber: "6+", stepKey: "saves", max: 4, rollsDice: true, invertThreshold: true, onConfirm: n => { got = n; } }, extra)); return w; };
  const hit = (w, re) => { const b = [...w.querySelectorAll("button")].find(x => re.test(x.textContent)); assert(b, String(re)); assert(!b.disabled, "desligado: " + re); b.click(); };
  assert(/Quantos se salvaram\?/.test(step().textContent)); hit(step(), /^1$/); assertEqual(got, 3);
  hit(step(), /^0$/); assertEqual(got, 4); hit(step(null, { stepKey: "save-boyz" }), /^4$/); assertEqual(got, 0);
  const none = step(null, { threshold: 999, bigNumber: "auto-falha" }); assert(!/salvaram/.test(none.textContent)); hit(none, /^Continuar$/); assertEqual(got, 4);
  const roll = (key, rs) => { win.eval("ui.dieMode = true"); win.__state.cycle.diceRolls[key] = rs; };
  roll("saves", [6, 5, 1]); assert([...step().querySelectorAll("button")].find(b => /^Confirmar/.test(b.textContent)).disabled, "faltam dados");
  roll("saves", [6, 5, 1, 6]); hit(step(), /^Confirmar 2$/); assertEqual(got, 2);
  roll("hazardous", [1, 2, 3, 6]); hit(step(null, { stepKey: "hazardous", threshold: 3, bigNumber: null }), /^Confirmar 2$/); assertEqual(got, 2);
  roll("saves", [6, 1, 1, 1]); hit(step(), /^Confirmar 1$/); assertEqual(got, 3);
});

test("[CLOSE-QUARTERS]: quem disparou o bolt rifle já não dispara a pistola, e fica a cinzento com a razão", () => {
  const { win, ids } = gameAll(squads);
  goto(win, "shoot"); tap(win, /Intercessor/);
  const x = win.findInstance(ids.sm), ws = win.weaponsForPhase(x, "shooting"), get = re => ws.find(w => re.test(w.name));
  const rifle = get(/^Bolt rifle - focused/), pistol = get(/^Bolt pistol/), gren = get(/^Grenade launcher - krak/), all = win.maxModelsAttacking(x, rifle);
  win.__state.cycle.modelsAttacking = all - 2; win.markWeaponUsed(ids.sm, rifle);
  assertEqual(win.maxModelsAttacking(x, pistol), 2, "sobram os que não dispararam");
  win.__state.cycle.modelsAttacking = 2; win.markWeaponUsed(ids.sm, rifle);
  assertEqual(win.maxModelsAttacking(x, pistol), 0); assert(win.maxModelsAttacking(x, gren) > 0, "o lança-granadas não é pistola");
  win.__state.cycle.weaponIdx = ""; win.render();
  const b = [...main(win).querySelectorAll(".wpn")].find(e => /^Bolt pistol/.test(e.textContent));
  assert(b.disabled && /a pistola ou as outras/.test(b.textContent), b.textContent);
  assert(/\[RAPID FIRE 1\] A metade do alcance ou menos, mais 1 ataque por arma/.test(main(win).textContent), "explica as palavras");
});

test("[CLOSE-QUARTERS] ao contrário: quem disparou a pistola já não usa o bolt rifle; os que sobram usam", () => {
  const { win, ids } = game(squads);
  goto(win, "shoot"); tap(win, /Intercessor/);
  const x = win.findInstance(ids.sm), ws = win.weaponsForPhase(x, "shooting"), get = re => ws.find(w => re.test(w.name));
  const all = win.maxModelsAttacking(x, get(/^Bolt rifle - focused/));
  win.__state.cycle.modelsAttacking = 3; win.markWeaponUsed(ids.sm, get(/^Bolt pistol/));
  assertEqual(win.maxModelsAttacking(x, get(/^Bolt rifle - saturation/)), all - 3);
});

test("Todas as unidades: disparar tudo nunca dá mais tiros do que modelos, e pistola e outras armas não se juntam", () => {
  const all = loadApp({ page: "mesa.html" }), units = all.eval("RAW_UNITS"); let seen = 0;
  Object.keys(units).forEach(f => units[f].forEach(d => {
    if ((d.ranged_weapons || []).length < 2 || d.keywords.some(k => /MONSTER|VEHICLE/.test(k))) return;
    const n = (d.ranged_weapons || []).length;
    [0, 1].forEach(back => {
      const { win, ids } = game(w => ({ x: add(w, "playerA", d.name), y: add(w, "playerB", d.name === "Boyz" ? "Gretchin" : "Boyz") }));
      goto(win, "shoot"); const x = win.findInstance(ids.x), live = win.totalLive(x);
      const ws = win.weaponsForPhase(x, "shooting"); let main = 0, cq = 0, extra = 0;
      (back ? ws.slice().reverse() : ws).forEach(w => {
        const k = win.isWeaponUsed(ids.x, w) ? 0 : win.maxModelsAttacking(x, w); if (!k) return;
        win.__state.cycle.modelsAttacking = k; win.markWeaponUsed(ids.x, w);
        if (win.eval("isCloseQuarters")(w)) cq += k; else if (w.additional) extra = Math.max(extra, k); else main += k;
      });
      seen++;
      assert(main + cq <= live, d.name + ": " + (main + cq) + " tiros de " + live + " modelos");
      assert(cq + extra <= live, d.name + ": pistola e arma extra no mesmo modelo");
    });
  }));
  assert(seen >= 14, "unidades vistas: " + seen);
});

test("Boyz: o Nob não tem Shoota nem Slugga; as especiais descontam-se das Shootas", () => {
  const { win, ids } = game(squads); goto(win, "shoot");
  const x = win.findInstance(ids.boyz), ws = win.weaponsForPhase(x, "shooting"), get = n => ws.find(w => w.name === n), max = n => win.maxModelsAttacking(x, get(n));
  const fire = (n, k) => { win.__state.cycle.modelsAttacking = k; win.markWeaponUsed(ids.boyz, get(n)); };
  assertEqual(max("Shoota"), 9); assertEqual(max("Slugga"), 9);
  fire("Big Shoota", 1); fire("Kombi-skorcha - Skorcha", 1); assertEqual(max("Shoota"), 8);
  fire("Shoota", 8); assertEqual([max("Slugga"), max("Burna")].join(), "0,0");
  const o = game(squads); goto(o.win, "shoot"); const y = o.win.findInstance(o.ids.boyz), wy = o.win.weaponsForPhase(y, "shooting"), m = n => o.win.maxModelsAttacking(y, wy.find(w => w.name === n));
  o.win.__state.cycle.modelsAttacking = 9; o.win.markWeaponUsed(o.ids.boyz, wy.find(w => w.name === "Shoota"));
  assertEqual([m("Slugga"), m("Big Shoota"), m("Rokkit Launcha - Busta"), m("Kombi-skorcha - Skorcha")].join(), "0,0,0,1", "só falta o Nob");
});

test("Wartrakks disparam as duas armas; a Land Speeder só uma das duas do meio", () => {
  const { win, ids } = gameAll(w => ({ ls: add(w, "playerA", "Land Speeder"), wt: add(w, "playerB", "Wartrakks") })); goto(win, "shoot");
  const run = (id, a, b) => { const x = win.findInstance(id), ws = win.weaponsForPhase(x, "shooting"), g = n => ws.find(w => w.name === n); win.__state.cycle.modelsAttacking = win.maxModelsAttacking(x, g(a)); win.markWeaponUsed(id, g(a)); return win.maxModelsAttacking(x, g(b)); };
  assert(run(ids.wt, "Kustom Shoota", "Multi-busta Launcha") > 0); assertEqual(run(ids.ls, "Onslaught gatling cannon", "Pyrecannon"), 0);
});

test("Preparar o jogo: cada unidade diz quantas miniaturas tem, com o líder à parte", () => {
  const win = loadApp({ page: "mesa.html" });
  const a = win.eval("EXERCITOS").find(x => x.size === "Pequeno" && x.faction === "Tyranids");
  win.loadArmy(a, "playerA"); win.render(); const t = text(win);
  ["12 miniaturas: 11 Neurogaunts e 1 Neurotyrant", "11 miniaturas: 10 Gargoyles e 1 Winged Tyranid Prime", "3 miniaturas"].forEach(x => assert(t.includes(x), x));
  assert(/(^|\D)1 miniatura(?!s)/.test(t), "Haruspex");
  win.loadArmy(win.eval("EXERCITOS").find(x => x.size === "Pequeno" && x.faction === "Orks"), "playerA"); win.render();
  assert(text(win).includes("12 miniaturas: 9 Boyz, 1 Boss Nob, 1 Warboss e 1 Bannernob"), "o Nob conta à parte");
});

test("Palavras das armas: todas as que existem nas fichas têm explicação", () => {
  const win = loadApp({ page: "mesa.html" });
  const known = Object.keys(win.eval("PALAVRAS_ARMA")), miss = new Set();
  win.eval("FACTIONS"); [].concat(...Object.values(win.eval("RAW_UNITS"))).forEach(d => (d.ranged_weapons || []).concat(d.melee_weapons || []).forEach(w => (w.keywords || []).forEach(k => { if (k !== "PISTOL" && !known.some(p => k === p || k.startsWith(p + " ") || k.startsWith(p + "-"))) miss.add(k); })));
  assertEqual([...miss].join(), "");
});

test("HEAVY: a pergunta é pela positiva; moveu-se mais de 3 polegadas acerta com 3+, não se moveu acerta com 2+", () => {
  [["Sim", "3+"], ["Não", "2+"]].forEach(([ans, need]) => {
    const { win, ids } = game(squads);
    const a = u(win, ids.sm), idx = win.weaponsForPhase(a, "shooting").findIndex(w => w.name === "Bolt rifle - focused");
    Object.assign(win.__state.cycle, { attackerId: ids.sm, weaponIdx: idx, targetId: ids.boyz, step: 1, modelsAttacking: 10, attacksRolled: 10, heavyStationary: null });
    const no = [...win.renderAttackCycle("shooting").querySelectorAll("select")][0]; no.value = [...no.options].find(o => o.textContent === "Não").value; no.onchange({ target: no }); // Bolter Discipline
    let w = win.renderAttackCycle("shooting"); assert(/moveu-se mais de 3" neste turno\?/.test(w.textContent), w.textContent.slice(0, 300));
    const sel = [...w.querySelectorAll("select")].find(x => /sem bónus/.test(x.textContent));
    sel.value = [...sel.options].find(o => o.textContent.startsWith(ans)).value; sel.onchange({ target: sel });
    w = win.renderAttackCycle("shooting"); assert(w.textContent.includes(need), ans + ": " + w.textContent.slice(0, 300));
  });
});

test("Níveis: cada um mostra só os stratagems que já se aprendem", () => {
  const { win } = game(squads);
  const n = () => { win.eval("ui.over={kind:'strat'}"); win.render(); const k = win.document.querySelectorAll(".strat").length, d = /Detachment, Ana/.test(text(win)); win.eval("ui.over=null"); win.render(); return k + (d ? "d" : ""); };
  const seen = [1, 2, 3, 4].map(l => { mesa(win).level = l; return n(); });
  assertEqual(seen.join(), "6,6,10,10d");
  mesa(win).level = 1; assert(!win.eval("canStrat('playerA','Explosives',0)"));
});

test("Adicionar: com a app vazia nada aparece como esgotado, nem as unidades de um só modelo", () => {
  const win = loadApp({ page: "mesa.html" });
  win.eval("FACTIONS").forEach(f => { win.eval("ui.over={kind:'add',pk:'playerA',fac:" + JSON.stringify(f.label) + "}"); win.render(); assert(!/já estão todos/.test(text(win)), f.label); });
  win.eval("ui.over={kind:'add',pk:'playerA',fac:'Orks'}"); win.render(); click(win, /Warboss/); click(win, /^Adicionar$/);
  assertEqual(win.__state.setup.playerA.units.length, 1);
  const b = [...win.document.querySelectorAll(".over .tile")].find(x => /Warboss/.test(x.textContent)); assert(b.disabled && /já estão todos/.test(b.textContent), "só há um Warboss");
});

test("Limpar tudo: pede confirmação, tira as unidades dos dois, guarda os nomes e dá para desfazer", () => {
  const { win } = game(squads); const st = win.__state;
  click(win, /^Menu$/); click(win, /^Limpar tudo$/); assertEqual(st.setup.playerA.units.length, 1, "ainda só avisou");
  click(win, /^Toca outra vez/);
  assertEqual(st.setup.playerA.units.length + st.setup.playerB.units.length, 0); assertEqual(st.setup.playerA.name, "Ana"); assert(!mesa(win).started);
  click(win, /^Desfazer$/); assertEqual(st.setup.playerA.units.length + st.setup.playerB.units.length, 2); assert(mesa(win).started);
});

test("Exércitos prontos: cabem nas miniaturas que há, têm Warlord com CP e pontos quase iguais em cada tamanho", () => {
  const pts = {};
  loadApp({ page: "mesa.html" }).eval("EXERCITOS").forEach((a, i) => {
    const win = loadApp({ page: "mesa.html" });
    a.units.forEach(([n, , l, s]) => { const d = win.findDatasheet(win.__library, n); if (l) assert(win.leadersFor(d).some(x => x.name === l), l); if (s) assert(win.supportersFor(d).some(x => x.name === s), s); });
    win.eval("loadArmy(EXERCITOS[" + i + "],'playerA')"); win.render();
    const p = win.__state.setup.playerA, models = p.units.reduce((s, x) => s + win.totalInitial(x), 0);
    assertEqual(p.units.length, a.units.length); assertEqual(models, a.units.reduce((s, x) => s + x[1] + (x[2] ? 1 : 0) + (x[3] ? 1 : 0), 0), a.faction + " " + a.size);
    Object.keys(win.eval("BOX_LIMITS")).forEach(n => assert(win.remainingCount(win.findDatasheet(win.__library, n)) >= 0, n));
    assert(win.findDatasheet(win.__library, a.units[0][2] || a.units[0][0]).warlordCp, "Warlord com CP"); assertEqual(mesa(win).warlord.playerA, String(p.units[0].id));
    assertEqual(win.playerTotalPoints(p), win.eval("armyPoints(EXERCITOS[" + i + "])")); (pts[a.size] = pts[a.size] || []).push(win.playerTotalPoints(p));
  });
  assertEqual(JSON.stringify(pts), JSON.stringify({ "Pequeno": [615, 595, 595], "Médio": [805, 815, 765, 775, 795, 765], "Grande": [965, 980, 995] }));
});

test("Exército pronto: escolhe-se nos botões, substitui o que lá estava e não deixa repetir as mesmas miniaturas", () => {
  const win = loadApp({ page: "mesa.html" }); add(win, "playerA", "Boyz"); win.render();
  const open = i => { [...win.document.querySelectorAll("button")].filter(b => b.textContent === "Exército pronto")[i].click(); };
  const choose = () => [...win.document.querySelectorAll(".over button")].filter(b => b.textContent === "Escolher");
  open(0); choose()[0].click(); assertEqual(win.__state.setup.playerA.units.length, 5); assert(win.__state.setup.playerA.units.every(x => x.faction === "Space Marines"));
  open(1); assertEqual(choose().map(b => +b.disabled).join(""), "100110000100"); choose()[1].click();
  assertEqual(win.__state.setup.playerB.units.length, 6); click(win, /^Começa/); assert(mesa(win).started);
});

test("Ajuda: todos os passos têm texto e o ? abre o do passo certo", () => {
  const { win } = game(squads);
  const ids = win.eval("STEPS.map(s => s.id).join()").split(",");
  ids.forEach(id => assert(win.eval("(AJUDA['" + id + "'] || []).length") > 0, "sem ajuda: " + id));
  assertEqual(win.eval("Object.keys(AJUDA).length"), ids.length);
  goto(win, "shoot"); click(win, /^\?$/);
  assert(/quantos se salvaram/.test(win.document.querySelector(".over").textContent));
  click(win, /^Fechar$/); assert(!win.document.querySelector(".over"));
});

test("Warlord: o botão diz o que dá, e a app avisa quando falta escolher", () => {
  const win = loadApp({ page: "mesa.html" });
  add(win, "playerA", "Intercessor Squad", { leader: "Captain with Relic Shield" }); add(win, "playerB", "Boyz"); win.render();
  assert(/Falta escolher o Warlord/.test(text(win)));
  click(win, /^Escolher como Warlord \(\+1 CP por ronda\)$/);
  assert(!/Falta escolher o Warlord/.test(text(win))); assert(/É o Warlord \(\+1 CP por ronda\)/.test(text(win)));
});

// Land Raider Redeemer, Redemptor e Eliminators (30/12/2026).
const pickW = (win, re) => { const b = [...main(win).querySelectorAll("button.wpn")].find(x => re.test(x.textContent)); if (!b) throw new Error("sem arma " + re + ": " + main(win).textContent.slice(0, 900)); return b; };
const attackBtn = win => [...main(win).querySelectorAll("button")].find(b => /^Atacar$/.test(b.textContent));

test("Unidades novas: pontos, wounds, uma de cada, e o ecrã de adicionar mostra-as", () => {
  const win = loadApp({ page: "mesa.html" });
  [["Land Raider Redeemer", 260, 16, 1], ["Redemptor Dreadnought", 180, 12, 1], ["Eliminator Squad", 85, 2, 3]].forEach(([n, p, w, k]) => {
    const id = add(win, "playerA", n), x = win.findRealUnit(id), d = win.findDatasheet(win.__library, n);
    assertEqual(win.unitPointsFor(win.__state.setup.playerA, x).points, p, n); assertEqual(Number(x.groups[0].stats.W), w, n);
    assertEqual(x.groups[0].initialCount, k, n); assertEqual(win.remainingCount(d), 0, n);
  });
});

test("Wrath of the Machine Spirit: 12\" dá [DEVASTATING WOUNDS]; ao longe pergunta; nunca contra VEHICLE", () => {
  const { win, ids } = game(w => ({ lr: add(w, "playerA", "Land Raider Redeemer"), boyz: add(w, "playerB", "Boyz"), mek: add(w, "playerB", "Big Mek Dakkarig") }));
  goto(win, "shoot"); tap(win, /Land Raider/);
  pickW(win, /esquerdo/).click(); tap(win, /^Boyz/);
  assert(/Wrath of the Machine Spirit: tem \[DEVASTATING/.test(text(win)), "a arma só chega a 12"); assert(!/o alvo está a 12/.test(text(win)));
  pickW(win, /esquerdo/).click(); pickW(win, /Twin assault/).click(); // o alvo já está escolhido
  assert(/o alvo está a 12" ou menos/.test(text(win))); 
  win.__state.cycle.cover = false; win.render();
  assert(attackBtn(win).disabled, "falta responder");
  win.__state.cycle.within12 = true; win.render(); assert(!attackBtn(win).disabled); attackBtn(win).click();
  const kw = t => win.conditionalWeaponKeywords(win.findInstance(ids.lr), win.weaponsForPhase(win.findInstance(ids.lr), "shooting").find(x => /Twin/.test(x.name)), win.findInstance(t)).keywords.join();
  assertEqual(win.__state.cycle.within12, true, "a resposta passa para o ataque");
  assert(/DEVASTATING/.test(kw(ids.boyz))); assert(!/DEVASTATING/.test(kw(ids.mek)));
  win.__state.cycle.within12 = false; assert(!/DEVASTATING/.test(kw(ids.boyz)));
});

test("Storm bolter: a resposta do Rapid Fire (12\") já serve para o Wrath", () => {
  const { win } = gameAll(w => ({ lr: add(w, "playerA", "Land Raider Redeemer"), boyz: add(w, "playerB", "Boyz") }));
  goto(win, "shoot"); tap(win, /Land Raider/); pickW(win, /Storm bolter/).click();
  win.__state.cycle.rapidFireHalfRange = true; win.render(); assert(/Wrath of the Machine Spirit: tem/.test(text(win))); assert(!/o alvo está a 12/.test(text(win)));
  win.__state.cycle.rapidFireHalfRange = false; win.render(); assert(!/Wrath of the Machine Spirit/.test(text(win)));
});

test("Hunter-killer missile: 1 vez por batalha; as outras armas do Land Raider continuam", () => {
  const { win, ids } = gameAll(w => ({ lr: add(w, "playerA", "Land Raider Redeemer"), boyz: add(w, "playerB", "Boyz") }));
  goto(win, "shoot"); tap(win, /Land Raider/);
  const w = () => win.weaponsForPhase(win.findInstance(ids.lr), "shooting"), hk = () => w().find(x => /Hunter/.test(x.name)), left = x => win.maxModelsAttacking(win.findInstance(ids.lr), x);
  win.__state.cycle.modelsAttacking = 1; win.__state.cycle.targetId = String(ids.boyz); win.markWeaponUsed(ids.lr, hk());
  assertEqual(left(hk()), 0); w().filter(x => !/Hunter/.test(x.name)).forEach(x => assertEqual(left(x), 1, x.name));
  goto(win, "turn-end"); next(win); goto(win, "turn-end"); next(win); goto(win, "shoot"); tap(win, /Land Raider/);
  assertEqual(left(hk()), 0, "na ronda seguinte também não");
  const b = pickW(win, /Hunter/); assert(b.disabled && /1 vez por batalha/.test(b.textContent));
});

test("Duty Eternal: -1 a ferir só quando a Strength passa a Toughness 10", () => {
  const { win, ids } = gameAll(w => ({ mek: add(w, "playerA", "Land Raider Redeemer"), boss: add(w, "playerB", "Redemptor Dreadnought") }));
  goto(win, "shoot");
  const wound = re => { const c = win.__state.cycle = win.__emptyCycle(), a = win.findInstance(ids.mek), ws = win.weaponsForPhase(a, "shooting"); c.attackerId = String(ids.mek); c.targetId = String(ids.boss); c.weaponIdx = String(ws.findIndex(x => re.test(x.name))); c.step = 2; c.hits = 1; c.modelsAttacking = 1; c.meltaHalfRange = false; c.rapidFireHalfRange = false; c.blastCleaveModels = 1; c.sustainedHits = 0; return win.renderAttackCycle("shooting").textContent; };
  const hk = wound(/Hunter/); assert(/DUTY ETERNAL/.test(hk) && /4\+/.test(hk), "S14 contra T10 fere com 3+; com -1, 4+: " + hk.slice(0, 300));
  assert(!/DUTY ETERNAL/.test(wound(/Multi-melta/)), "S10 não é maior que T10");
});

test("Redemptor: uma arma de cada par, Sustained Hits não vale contra VEHICLE", () => {
  const { win, ids } = gameAll(w => ({ r: add(w, "playerA", "Redemptor Dreadnought"), boyz: add(w, "playerB", "Boyz"), mek: add(w, "playerB", "Big Mek Dakkarig") }));
  goto(win, "shoot"); tap(win, /Redemptor/); assert(/Falta uma arma, ou há uma a mais/.test(text(win)));
  const ws = () => win.weaponsForPhase(win.findInstance(ids.r), "shooting"), left = re => win.maxModelsAttacking(win.findInstance(ids.r), ws().find(x => re.test(x.name)));
  const hits = t => { const c = win.__state.cycle = win.__emptyCycle(); c.attackerId = String(ids.r); c.targetId = String(t); c.weaponIdx = "0"; c.step = 1; c.hits = 5; c.modelsAttacking = 1; c.attacksConfirmed = true; win.renderAttackCycle("shooting"); c.step = 2; return win.renderAttackCycle("shooting").textContent; };
  assert(/6 naturais/i.test(hits(ids.boyz)), "contra infantaria pergunta os 6"); assert(!/6 naturais/i.test(hits(ids.mek)), "contra VEHICLE não");
  const c = win.__state.cycle = win.__emptyCycle(); c.modelsAttacking = 1; c.targetId = String(ids.boyz); win.markWeaponUsed(ids.r, ws().find(x => /^Heavy onslaught/.test(x.name)));
  assertEqual(left(/standard/), 0); assertEqual(left(/supercharge/), 0); assertEqual(left(/^Heavy flamer/), 1); assertEqual(left(/^Storm/), 1);
});

test("Eliminators: Optics ignora a cobertura na unidade toda; cada modelo dispara uma arma; têm Stealth", () => {
  const { win, ids } = gameAll(w => ({ e: add(w, "playerA", "Eliminator Squad"), boyz: add(w, "playerB", "Boyz") }));
  goto(win, "shoot"); tap(win, /Eliminator/);
  tap(win, /Ignorar a cobertura/); pickW(win, /Bolt sniper/).click();
  assert(!/está em cobertura\?/.test(text(win)), "já não pergunta pela cobertura"); 
  const ws = win.weaponsForPhase(win.findInstance(ids.e), "shooting"), left = re => win.maxModelsAttacking(win.findInstance(ids.e), ws.find(x => re.test(x.name)));
  assertEqual(left(/Las/), 3); assertEqual(left(/Instigator/), 1);
  win.__state.cycle.modelsAttacking = 1; win.markWeaponUsed(ids.e, ws.find(x => /Las/.test(x.name)));
  assertEqual(left(/sniper/), 2); assertEqual(left(/pistol/), 2);
  assertEqual(win.eval("covered(findRealUnit(" + ids.e + "), {keywords:['IGNORES COVER']})"), true);
});

// Transportes: Land Raider e Trukk (30/12/2026).
const f = (win, id) => win.findRealUnit(id);
const put = (win, a, t) => { win.__state.game.mesa.inside[a] = String(t); };
const nc = (win, id) => win.eval("noCharge(findRealUnit(" + id + "))");
const onT = (win, pk) => win.eval("onTable('" + pk + "').map(u=>u.id).join()").split(",");
const lrGame = extra => game(w => { const ids = { lr: add(w, "playerA", "Land Raider Redeemer"), sm: add(w, "playerA", "Intercessor Squad", { count: 5, leader: "Captain with Relic Shield" }), boyz: add(w, "playerB", "Boyz") }; put(w, ids.sm, ids.lr); if (extra) extra(w, ids); return ids; });

test("Preparar: põe-se dentro do Land Raider; Jump Pack não entra, Eradicators ocupam 2, e não passa dos lugares", () => {
  const win = loadApp({ page: "mesa.html" });
  const lr = add(win, "playerA", "Land Raider Redeemer"), sm = add(win, "playerA", "Intercessor Squad", { count: 10 }), er = add(win, "playerA", "Eradicator Squad with Heavy Bolters"), v = add(win, "playerA", "Vanguard Veteran Squad with Jump Packs"), el = add(win, "playerA", "Eliminator Squad");
  win.render();
  const rides = id => win.eval("ridesFor(findRealUnit(" + id + ")).length");
  assertEqual(rides(v), 0, "Jump Pack"); assertEqual(rides(er), 1); assertEqual(rides(lr), 0);
  click(win, /^Pôr dentro do Land Raider/); // Intercessors: 10
  assertEqual(mesa(win).inside[sm], String(lr)); assert(/Leva 10 de 14 lugares/.test(text(win)));
  assertEqual(rides(er), 0, "3 Eradicators são 6 lugares e só há 4"); assertEqual(rides(el), 1);
  click(win, /^Sair do Land Raider/); assertEqual(mesa(win).inside[sm], undefined);
});

test("Dentro do transporte não está na mesa: não é alvo, não dispara; o começo do jogo guarda quem vai lá dentro", () => {
  const { win, ids } = lrGame();
  assert(!onT(win, "playerA").includes(String(ids.sm))); assertEqual(win.eval("riders(findRealUnit(" + ids.lr + ")).length"), 1);
  assert(/Dentro do Land Raider/.test(text(win)));
  goto(win, "shoot"); assert(!/Intercessor/.test(main(win).textContent), "não aparece para disparar");
});

test("Assault Ramp: o Land Raider move, eles saem e podem fazer charge mas já não movem", () => {
  const { win, ids } = lrGame();
  goto(win, "move"); tap(win, /Land Raider/); tap(win, /^Move 12/);
  tap(win, /Intercessor/); assert(/Assault Ramp/.test(main(win).textContent)); tap(win, /^Sai agora$/);
  assert(onT(win, "playerA").includes(String(ids.sm))); assertEqual(nc(win, ids.sm), null);
  assert(win.eval("!!moveOf(findRealUnit(" + ids.sm + "))"), "já está marcada");
  assertEqual(win.eval("ridesFor(findRealUnit(" + ids.sm + ")).length"), 1);
  tap(win, /Intercessor/); assert(!/Move e entra/.test(main(win).textContent), "não volta a entrar no mesmo turno");
});

test("Sair antes de o transporte se mexer: ainda move, e o [HEAVY] não conta como parada", () => {
  const { win, ids } = lrGame();
  goto(win, "move"); tap(win, /Intercessor/); tap(win, /^Sai e depois move$/); 
  assert(onT(win, "playerA").includes(String(ids.sm))); tap(win, /^Parada$/);
  assertEqual(nc(win, ids.sm), null);
  assert(win.eval("outNow(findRealUnit(" + ids.sm + "))"));
  win.eval("startAttack(findRealUnit(" + ids.sm + "), findRealUnit(" + ids.boyz + "), weaponsForPhase(findInstance(" + ids.sm + "),'shooting')[0], 'shooting', false)");
  assertEqual(win.__state.cycle.heavyStationary, false);
});

test("Se o transporte avança, ninguém sai; quem entra neste turno só sai no próximo", () => {
  const { win, ids } = lrGame((w, i) => { i.el = add(w, "playerA", "Eliminator Squad"); });
  goto(win, "move"); tap(win, /Eliminator/); tap(win, /^Move e entra no Land Raider/);
  assertEqual(mesa(win).inside[ids.el], String(ids.lr));
  tap(win, /Eliminator/); assert(/só pode sair no próximo/.test(main(win).textContent)); tap(win, /^Outra unidade$/);
  tap(win, /^.*Land Raider/); tap(win, /^Avança/); tap(win, /^3$/);
  tap(win, /Intercessor/); assert(/ninguém pode sair/.test(main(win).textContent)); assert(![...main(win).querySelectorAll("button")].some(b => /^Sai/.test(b.textContent)));
  goto(win, "turn-end"); next(win); goto(win, "turn-end"); next(win); goto(win, "move");
  tap(win, /Eliminator/); tap(win, /^Sai e depois move$/); assert(onT(win, "playerA").includes(String(ids.el)));
});

test("Transporte destruído: saída de emergência com dados, battle-shocked e sem charge", () => {
  const { win, ids } = lrGame();
  goto(win, "shoot"); f(win, ids.lr).groups[0].liveCount = 0; win.render();
  assert(/Saída de emergência/.test(text(win)) && /Lança 6 dados/.test(text(win)), "5 Intercessors e o Captain");
  assertEqual(f(win, ids.sm).battleshocked, true); tap(win, /^2$/);
  assertEqual(f(win, ids.sm).groups.reduce((s, g) => s + g.liveCount, 0), 5, "2 mortal wounds matam 1 Intercessor");
  assert(!/Battle-shock$/.test(main(win).querySelector("h1").textContent)); assertEqual(nc(win, ids.sm), "Saiu do transporte");
  assert(onT(win, "playerA").includes(String(ids.sm)));
});

test("Na reserva, quem vai lá dentro entra com ele; se o transporte se perde na ronda 3, perdem-se todos", () => {
  const { win, ids } = lrGame((w, i) => { mesa(w).reserves[i.lr] = true; });
  goto(win, "turn-end"); next(win); goto(win, "turn-end"); next(win);
  goto(win, "reserves"); tap(win, /Land Raider/); assert(/já se mexeu/.test(main(win).textContent)); tap(win, /^Sai agora$/);
  assertEqual(nc(win, ids.sm), "Saiu do transporte");
  const g = lrGame((w, i) => { mesa(w).reserves[i.lr] = true; add(w, "playerA", "Eliminator Squad"); });
  for (let i = 0; i < 6; i++) { goto(g.win, "turn-end"); next(g.win); }
  assertEqual(f(g.win, g.ids.sm).groups.reduce((s, x) => s + x.liveCount, 0), 0); assert(!/Saída de emergência/.test(text(g.win)));
});

test("Trukk: Firing Deck deixa disparar de dentro, e sair depois de ele mover tira o charge", () => {
  const { win, ids } = game(w => { const i = { tr: add(w, "playerA", "Trukk"), boyz: add(w, "playerA", "Boyz", { count: 10 }), g: add(w, "playerA", "Gretchin", { count: 10 }), sm: add(w, "playerB", "Intercessor Squad") }; put(w, i.boyz, i.tr); return i; });
  assertEqual(win.eval("seats(findRealUnit(" + ids.g + "),{double:[]})"), 5, "2 Gretchin ocupam 1 lugar"); assertEqual(win.eval("ridesFor(findRealUnit(" + ids.g + ")).length"), 0, "10 + 5 passa de 12");
  goto(win, "shoot"); assert(/Firing Deck/.test(main(win).textContent)); tap(win, /^Boyz/); assert(/Com que arma/.test(main(win).textContent)); assert(!/Faz uma ação/.test(main(win).textContent));
  tap(win, /^Outra unidade$/); goto(win, "turn-end"); next(win); goto(win, "move-react"); assert(/Pilin' Out/.test(text(win))); 
  goto(win, "turn-end"); next(win); goto(win, "move"); tap(win, /^Trukk/); tap(win, /^Move 12/); tap(win, /^Boyz/); tap(win, /^Sai agora$/);
  assertEqual(nc(win, ids.boyz), "Saiu do transporte");
});

test("Exércitos prontos: os transportes começam com gente dentro e nunca acima dos lugares", () => {
  const got = [];
  loadApp({ page: "mesa.html" }).eval("EXERCITOS").forEach((a, i) => {
    const win = loadApp({ page: "mesa.html" }); win.eval("loadArmy(EXERCITOS[" + i + "],'playerA')"); win.render();
    win.__state.setup.playerA.units.filter(x => win.eval("transportOf")(x)).forEach(t => got.push(t.datasheetNames[0] + " " + win.eval("riders")(t).length + "/" + win.eval("seatsUsed")(t)));
  });
  assertEqual(got.join(", "), "Trukk 1/12, Land Raider Redeemer 2/12, Trukk 1/12, Trukk 1/11, Land Raider Redeemer 2/11, Trukk 1/12");
});

test("Exércitos médios: dois por fação, um com muitas unidades e outro com a peça cara", () => {
  const m = loadApp({ page: "mesa.html" }).eval("EXERCITOS").filter(a => a.size === "Médio");
  ["Space Marines", "Orks", "Tyranids"].forEach(f => { const [a, b] = ["muitas unidades", "peça cara"].map(k => m.find(x => x.faction === f && x.kind === k)); assert(a && b, f); assert(a.units.length > b.units.length, f); });
});

// Bloquear em vez de só avisar (30/12/2026).
const fell = (doctrine, level) => { const g = game(w => ({ sm: add(w, "playerA", "Intercessor Squad", { count: 5 }), boyz: add(w, "playerB", "Boyz") })); const { win, ids } = g; if (level) mesa(win).level = level;
  if (doctrine) mesa(win).doctrine.playerA.active = { name: "Tactical", from: 0 };
  win.eval("pair(findRealUnit(" + ids.sm + "),findRealUnit(" + ids.boyz + "))"); goto(win, "move"); tap(win, /^Intercessor/); tap(win, /^Retirada ordenada/); return g; };
const has = (win, re) => [...main(win).querySelectorAll("button")].some(b => !b.disabled && re.test(b.textContent));

test("Quem recuou não dispara nem faz charge: a app bloqueia e deixa corrigir", () => {
  const { win, ids } = fell(false);
  goto(win, "shoot"); tap(win, /^Intercessor/); assert(/não pode disparar neste turno/.test(main(win).textContent)); assert(!has(win, /Bolt rifle/));
  tap(win, /^Está bem$/); goto(win, "charge"); tap(win, /^Intercessor/); assert(/não pode fazer charge/.test(main(win).textContent)); assert(!has(win, /^7$/));
  tap(win, /^Apagar o movimento$/); assert(has(win, /^7$/), "corrigido"); assertEqual(nc(win, ids.sm), null);
});

test("Com a Tactical Doctrine recua, dispara e faz charge; no nível 4 só avisa", () => {
  let win = fell(true).win; goto(win, "shoot"); tap(win, /^Intercessor/); assert(has(win, /Bolt rifle/)); win.__state.cycle = win.emptyCycle(); goto(win, "charge"); tap(win, /^Intercessor/); assert(has(win, /^7$/));
  win = fell(false, 4).win; goto(win, "shoot"); tap(win, /^Intercessor/); assert(/Só dispara se houver uma regra/.test(main(win).textContent)); assert(has(win, /Bolt rifle/));
});

test("Depois de avançar só ficam livres as armas [ASSAULT]; um alvo em combate com outra unidade fica bloqueado", () => {
  const { win, ids } = game(w => ({ sm: add(w, "playerA", "Intercessor Squad", { count: 5 }), v: add(w, "playerA", "Vanguard Veteran Squad with Jump Packs"), boyz: add(w, "playerB", "Boyz"), g: add(w, "playerB", "Gretchin") }));
  goto(win, "move"); tap(win, /^Intercessor/); tap(win, /^Avança/); tap(win, /^3$/);
  win.eval("pair(findRealUnit(" + ids.v + "),findRealUnit(" + ids.boyz + "))"); goto(win, "shoot"); tap(win, /^Intercessor/);
  assert(!has(win, /Bolt rifle - focused/)); assert(/Avançou: só dispara armas/.test(main(win).textContent)); 
  if (has(win, /Bolt rifle - saturation/) && win.__state.cycle.weaponIdx === "") tap(win, /Bolt rifle - saturation/);
  assert(!has(win, /^Boyz/), "Boyz em combate com os Vanguard"); assertEqual(win.__state.cycle.targetId, String(ids.g));
});

test("Preparar o jogo: sair do transporte não apaga a unidade, e apagar do exército pede confirmação", () => {
  const { win, ids } = game(w => ({ lr: add(w, "playerA", "Land Raider Redeemer"), sm: add(w, "playerA", "Intercessor Squad", { count: 5 }), boyz: add(w, "playerB", "Boyz") }));
  mesa(win).started = false; win.eval("board(findRealUnit(" + ids.sm + "),findRealUnit(" + ids.lr + "))"); win.render();
  const n = () => win.__state.setup.playerA.units.length, all = re => [...win.document.querySelectorAll("button")].filter(b => re.test(b.textContent));
  assertEqual(all(/^Tirar$/).length, 0); all(/^Sair do Land Raider/)[0].click();
  assertEqual(n(), 2); assertEqual(mesa(win).inside[ids.sm], undefined); assertEqual(win.eval("onTable('playerA').length"), 2);
  all(/^Apagar do exército$/)[1].click(); assertEqual(n(), 2, "um toque não apaga"); all(/^Apagar mesmo/)[0].click(); assertEqual(n(), 1);
});

// Cores das armas ligadas (30/12/2026).
test("Armas ligadas têm a mesma cor; no Land Raider nenhuma está ligada", () => {
  const { win } = gameAll(w => ({ lr: add(w, "playerA", "Land Raider Redeemer"), rd: add(w, "playerA", "Redemptor Dreadnought"), sm: add(w, "playerA", "Intercessor Squad", { count: 5 }), boyz: add(w, "playerB", "Boyz") }));
  goto(win, "shoot");
  const cor = re => { const b = [...main(win).querySelectorAll(".wpn")].find(x => re.test(x.textContent)); return (b.className.match(/lk\d/) || ["cinzento"])[0]; }, pick = re => { win.__state.cycle = win.emptyCycle(); win.render(); tap(win, re); };
  pick(/^Intercessor/);
  assertEqual(cor(/rifle - focused/), cor(/rifle - saturation/)); assertEqual(cor(/Bolt pistol/), cor(/rifle - focused/)); assertEqual(cor(/launcher - frag/), cor(/launcher - krak/));
  assert(cor(/launcher - frag/) !== cor(/rifle - focused/) && cor(/launcher - frag/) !== "cinzento"); assert(/Cada modelo usa só uma destas/.test(main(win).textContent));
  pick(/^Land Raider/); assertEqual([...main(win).querySelectorAll(".wpn[class*=lk]")].length, 0); assert(/Pode usar todas/.test(main(win).textContent));
  pick(/^Redemptor/); assertEqual(new Set([/^Heavy onslaught/, /^Heavy flamer/, /^Fragstorm/, /^Icarus/].map(cor)).size, 4); assertEqual(cor(/^Icarus/), "cinzento"); assertEqual(cor(/supercharge/), cor(/^Heavy onslaught/));
});

// Armas montadas (30/12/2026).
const armas = (win, id, ph) => win.eval("weaponsForPhase(findInstance(" + id + "),'" + (ph || "shooting") + "').map(w => w.name).join('|')");
const pts = (win, pk) => win.eval("playerTotalPoints(state.setup." + pk + ")");
const monta = (win, id, ...res) => { win.eval("ui.over = { kind: 'gear', id: " + id + " }; render()"); res.forEach(re => { const b = [...win.document.querySelectorAll("button")].find(x => re.test(x.textContent)); assert(b, "sem botão " + re); b.click(); }); win.eval("ui.over = null; render()"); };

test("Armas montadas: de base só o que vem na caixa; marcar mostra, soma pontos e fica guardado", () => {
  const { win, ids } = game(w => ({ lr: add(w, "playerA", "Land Raider Redeemer"), rd: add(w, "playerA", "Redemptor Dreadnought"), el: add(w, "playerA", "Eliminator Squad"), boyz: add(w, "playerB", "Boyz") }));
  assertEqual(armas(win, ids.lr), "Flamestorm cannon - esquerdo|Flamestorm cannon - direito|Twin assault cannon");
  assertEqual(armas(win, ids.rd), "Heavy onslaught gatling cannon|Heavy flamer|Fragstorm grenade launchers"); assertEqual(armas(win, ids.el), "Bolt sniper rifle|Bolt pistol"); assertEqual(pts(win, "playerA"), 525);
  monta(win, ids.lr, /^Multi-melta/, /^Hunter-killer/); assert(/Multi-melta\|Hunter-killer missile$/.test(armas(win, ids.lr)) && !/Storm bolter/.test(armas(win, ids.lr))); assertEqual(pts(win, "playerA"), 525);
  monta(win, ids.rd, /^Macro plasma/, /^Icarus/); assertEqual(armas(win, ids.rd), "Macro plasma incinerator - standard|Macro plasma incinerator - supercharge|Heavy flamer|Fragstorm grenade launchers|Icarus rocket pod"); assertEqual(pts(win, "playerA"), 535);
  monta(win, ids.el, /^Instigator/, /^2$/); assertEqual(armas(win, ids.el), "Las fusil|Instigator bolt carbine|Bolt pistol"); assertEqual(pts(win, "playerA"), 545);
  assertEqual(win.eval("maxModelsAttacking(findInstance(" + ids.el + "), weaponsForPhase(findInstance(" + ids.el + "),'shooting')[0])"), 2);
  win.eval("state.setup.playerA.units = []; startNewGame(); addUnitToPlayer('playerA', findDatasheet(library, 'Land Raider Redeemer'))");
  assert(/Hunter-killer/.test(armas(win, win.__state.setup.playerA.units[0].id)), "lembra-se no jogo seguinte");
});

test("Armas montadas: Nob, Trukk, Mek Gunz, Warboss e sargento", () => {
  const { win, ids } = game(w => ({ b: add(w, "playerA", "Boyz"), t: add(w, "playerA", "Trukk"), m: add(w, "playerA", "Mek Gunz"), wb: add(w, "playerA", "Warboss"), sm: add(w, "playerB", "Intercessor Squad", { count: 5 }) }));
  assertEqual(armas(win, ids.b, "fight"), "Choppa|Kustom choppa"); assert(/Kombi-skorcha/.test(armas(win, ids.b)));
  monta(win, ids.b, /^Big choppa/); assertEqual(armas(win, ids.b, "fight"), "Choppa|Big choppa"); assert(!/Kombi/.test(armas(win, ids.b)) && /Burna/.test(armas(win, ids.b)));
  assertEqual(armas(win, ids.t) + "/" + armas(win, ids.t, "fight"), "Dual Big Shoota/Spiked Ram"); monta(win, ids.t, /^Buzzsaw/); assertEqual(armas(win, ids.t, "fight"), "Spiked Ram|Buzzsaw");
  assertEqual(armas(win, ids.m), "Smasha Gun"); monta(win, ids.m, /^Traktor/, /Smasha Gun/); assertEqual(armas(win, ids.m), "Traktor Kannon"); monta(win, ids.m, /Traktor/); assertEqual(armas(win, ids.m), "Smasha Gun", "nunca fica sem canhão");
  assertEqual(armas(win, ids.wb) + "/" + armas(win, ids.wb, "fight"), "Kustom shoota/Kustom choppa");
  assertEqual(armas(win, ids.sm, "fight"), "Knives and fists"); assert(!/Grenade/.test(armas(win, ids.sm))); monta(win, ids.sm, /^Power fist/, /^Grenade launcher/); assertEqual(armas(win, ids.sm, "fight"), "Knives and fists|Power fist"); assert(/krak/.test(armas(win, ids.sm)));
});

test("Armas montadas: todos os nomes existem nas fichas", () => {
  const { win } = game(w => ({ a: add(w, "playerA", "Boyz"), b: add(w, "playerB", "Intercessor Squad", { count: 5 }) }));
  const bad = win.eval("[].concat(...Object.keys(EQUIPAMENTO).map(n => { const d = findDatasheet(library, n), all = d ? d.ranged_weapons.concat(d.melee_weapons).map(w => w.name) : []; return [].concat(...EQUIPAMENTO[n].map(s => s.n ? [s.n, s.swap] : [].concat(...(s.one || s.any).map(o => o[1])))).filter(x => !all.includes(x)).map(x => n + ': ' + x); })).join('; ')");
  assertEqual(bad, "");
});

test("Overwatch: o 6 não é critical hit (15.09), por isso LETHAL HITS e SUSTAINED HITS não contam", () => {
  const see = (unit, count, foe, weapon) => { const { win, ids } = game(w => ({ foe: add(w, "playerA", foe), u: add(w, "playerB", unit, { count }) })); goto(win, "move-react");
    win.eval("M().snap = { id: '" + ids.u + "' }; state.cycle = emptyCycle()"); const c = win.__state.cycle; c.attackerId = String(ids.u);
    c.weaponIdx = String(win.eval("weaponsForPhase(findInstance(" + ids.u + "),'shooting').findIndex(w => w.name === '" + weapon + "')")); c.targetId = String(ids.foe); c.modelsAttacking = 9; c.rapidFireHalfRange = false; c.snap = true; c.step = 1; win.render();
    assert(!/Ammo Runts/.test(main(win).textContent)); c.hits = 2; c.step = 2; win.render(); return c; };
  let c = see("Boyz", 10, "Intercessor Squad", "Shoota"); assertEqual(c.step + "/" + c.wounds, "2/null", "os 2 acertos ainda têm de ferir");
  c = see("Boyz", 10, "Land Raider Redeemer", "Shoota"); assertEqual(c.step + "/" + c.wounds, "2/null", "contra VEHICLE não há LETHAL HITS");
  c = see("Eradicator Squad with Heavy Bolters", 3, "Boyz", "Heavy bolter"); assertEqual(c.sustainedHits, null);
});

test("Overwatch com o Land Raider: usa todas as armas, mas sempre contra o mesmo alvo", () => {
  const { win, ids } = game(w => ({ boyz: add(w, "playerA", "Boyz"), g: add(w, "playerA", "Gretchin", { count: 10 }), lr: add(w, "playerB", "Land Raider Redeemer") }));
  goto(win, "move-react"); tap(win, /^Usar$/); tap(win, /^Land Raider/); assertEqual(mesa(win).snap.id, String(ids.lr));
  const foes = () => win.eval("targetsFor(findRealUnit(" + ids.lr + "), weaponsForPhase(findInstance(" + ids.lr + "),'shooting')[2], 'shooting').map(t => String(t.id)).join()");
  assertEqual(foes(), ids.boyz + "," + ids.g);
  win.eval("state.cycle.targetId = '" + ids.boyz + "'; state.cycle.modelsAttacking = 1; markWeaponUsed(" + ids.lr + ", weaponsForPhase(findInstance(" + ids.lr + "),'shooting')[2])");
  assertEqual(foes(), String(ids.boyz)); assertEqual(win.eval("availModels(findRealUnit(" + ids.lr + "), weaponsForPhase(findInstance(" + ids.lr + "),'shooting')[0])"), 1, "as outras armas continuam");
});

test("[TORRENT] acerta sempre: a app não pergunta quantos acertam e passa logo a ferir", () => {
  const { win } = game(w => ({ lr: add(w, "playerA", "Land Raider Redeemer"), boyz: add(w, "playerB", "Boyz", { count: 10 }) }));
  goto(win, "shoot"); tap(win, /^Land Raider/); tap(win, /^Flamestorm cannon - esquerdo/);
  for (let i = 0; i < 6 && win.__state.cycle.step < 2; i++) { const no = [...main(win).querySelectorAll(".yn button")].find(b => b.textContent === "Não" && !b.className); if (no) no.click(); else tap(win, /^Atacar$/); }
  assertEqual(win.__state.cycle.step + "/" + win.__state.cycle.hits, "2/8"); const t = main(win).textContent; assert(/Quantos feriram/.test(t) && /os 8 ataques acertam todos/.test(t), t.slice(0, 400));
});

test("[BLAST]: a segunda arma conta os modelos do início, não os que sobraram; no turno seguinte conta de novo", () => {
  const { win, ids } = game(w => ({ lr: add(w, "playerA", "Land Raider Redeemer"), boyz: add(w, "playerB", "Boyz", { count: 10 }) }));
  goto(win, "shoot"); const atk = re => { win.__state.cycle = win.emptyCycle(); win.__state.cycle.attackerId = String(ids.lr); win.render(); tap(win, re); for (let i = 0; i < 6 && win.__state.cycle.step < 2; i++) { const no = [...main(win).querySelectorAll(".yn button")].find(b => b.textContent === "Não" && !b.className); if (no) no.click(); else tap(win, /^Atacar$/); } return win.__state.cycle.hits; };
  const uni = () => win.eval("findRealUnit(" + ids.boyz + ")");
  assertEqual(atk(/^Flamestorm cannon - esquerdo/), 8);
  win.eval("markWeaponUsed(" + ids.lr + ", weaponsForPhase(findInstance(" + ids.lr + "),'shooting')[0])"); uni().groups.forEach(g => { g.liveCount = Math.min(g.liveCount, 4); });
  assertEqual(atk(/^Flamestorm cannon - direito/), 8, "ainda conta os 10 do início");
  win.eval("M().uses = {}"); assertEqual(atk(/^Flamestorm cannon - direito/), 6, "ativação nova com 5 vivos");
});

run();
