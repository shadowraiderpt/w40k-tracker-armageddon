// Carrega em botões ao acaso na app de mesa durante jogos inteiros: node fuzz-mesa.js [semente] [toques]
const { loadApp } = require("./load-app");
let seed = Number(process.argv[2] || 1); const N = Number(process.argv[3] || 2500);
const rnd = () => { seed = (seed * 1103515245 + 12345) & 0x7fffffff; return seed / 0x7fffffff; };
const errs = [];
const win = loadApp({ page: "mesa.html", beforeParse: w => { w.addEventListener("error", e => errs.push(String(e.error && e.error.stack || e.message).slice(0, 400))); } });
const st = win.__state, lib = Object.values(win.__RAW_UNITS), f = n => win.findDatasheet(win.__library, n);
const pick = a => a[Math.floor(rnd() * a.length)];
function armies() {
  st.game.mesa.level = 1 + Math.floor(rnd() * 4);
  const facs = lib.slice().sort(() => rnd() - 0.5).slice(0, 2);
  facs.forEach((list, i) => list.forEach(d => { const ds = f(d.name); if ((ds.support_for || []).length && !(ds.leader_for || []).length) return;
    const l = win.leadersFor(ds).filter(x => win.remainingCount(x) > 0), s = win.supportersFor(ds).filter(x => win.remainingCount(x) > 0);
    win.addUnitToPlayer(i ? "playerB" : "playerA", ds, { leaderDs: rnd() < 0.7 ? pick(l) : null, supportDs: rnd() < 0.7 ? pick(s) : null }); }));
  ["playerA", "playerB"].forEach(pk => st.setup[pk].units.forEach(u => { if (rnd() < 0.6) win.eval("(u=>{const r=ridesFor(u);if(r.length)board(u,r[0]);})(findRealUnit(" + JSON.stringify(u.id) + "))"); }));
  ["playerA", "playerB"].forEach(pk => { const us = st.setup[pk].units; if (us.length && rnd() < 0.6) st.game.mesa.reserves[pick(us).id] = true; st.game.mesa.warlord[pk] = String(us[0].id); });
}
armies(); win.render();
const seen = {}; let games = 0, turns = 0, stuck = 0, last = "";
for (let i = 0; i < N; i++) {
  if (!st.game.mesa.started) { const b = [...win.document.querySelectorAll("button")].filter(x => /^Começa/.test(x.textContent)); pick(b).click(); }
  const m = st.game.mesa; seen[m.step + (m.queue.length ? ":" + m.queue[0].kind : "") + (st.cycle.step ? ":atk" + st.cycle.step : "")] = 1;
  const root = win.document.getElementById("root");
  if (st.game.ended) { games++; st.setup.playerA.units = []; st.setup.playerB.units = []; win.startNewGame(); st.game.mesa = win.eval("freshMesa()"); armies(); win.render(); continue; }
  let bs = [...root.querySelectorAll(".stage button, .dock button")].filter(b => !b.disabled && b.style.display !== "none" && !/Menu|Desfazer|Ficar aqui/.test(b.textContent));
  if (rnd() < 0.02) bs = [...root.querySelectorAll("button")].filter(b => /Desfazer/.test(b.textContent) && !b.disabled);
  else if (rnd() < 0.6) { const c = bs.filter(b => b.closest(".stage")); if (c.length) bs = c; }
  if (!bs.length) { errs.push("sem botões em " + m.step + " " + root.textContent.slice(0, 200)); break; }
  const b = pick(bs), label = b.textContent.slice(0, 40), at = m.step + "/" + st.cycle.step, n = errs.length;
  root.querySelectorAll("input[type=checkbox]").forEach(x => { if (rnd() < 0.3) { x.checked = true; x.onchange && x.onchange(); } });
  b.click();
  if (errs.length > n) errs[errs.length - 1] = at + " [" + label + "] " + errs[errs.length - 1];
  if (!root.querySelector(".stage")) { errs.push("ecrã vazio depois de " + label); break; }
  if (/undefined|NaN|\[object/.test(root.textContent)) errs.push(at + " [" + label + "] texto estranho: " + (root.textContent.match(/.{60}(undefined|NaN|\[object).{40}/) || [""])[0]);
  ["playerA", "playerB"].forEach(pk => { if (st.setup[pk].cp < 0) errs.push("CP negativo"); st.setup[pk].units.forEach(u => u.groups.forEach(g => { if (g.liveCount < 0 || g.liveCount > g.initialCount || g.woundsRemainingOnCurrent > g.stats.W || g.woundsRemainingOnCurrent < 0) errs.push(at + " [" + label + "] contagem inválida " + g.label + " " + g.liveCount + "/" + g.woundsRemainingOnCurrent); })); });
  if (errs.length > 12) break;
}
console.log("semente " + process.argv[2] + ": jogos=" + games + " ronda=" + st.game.round + " ecrãs diferentes=" + Object.keys(seen).length + " erros=" + new Set(errs).size);
[...new Set(errs)].slice(0, 8).forEach(e => console.log("  " + e));
if (process.argv[4]) console.log(Object.keys(seen).sort().join(" "));
process.exit(errs.length ? 1 : 0);
