// App de mesa: conduz o turno passo a passo num tablet deitado.
// Usa o motor (motor.js) para estado, fichas e contas, e regras.js para os avisos.
// A app avisa e nunca bloqueia; distâncias e terreno perguntam-se. Tudo se desfaz.

// ---------------------------------------------------------------------------
// Estado desta app: state.game.mesa (grava-se com o resto). ui não se grava.
// ---------------------------------------------------------------------------
function freshMesa() {
  return {
    started: false, step: "cmd-start", entered: {}, notes: [], queue: [], sel: null,
    moves: {}, charges: {}, actions: {}, tested: {}, pairs: [], inside: {}, boarded: {}, out: {}, reserves: {}, deep: {}, warlord: {},
    uses: {}, sizes: {}, strat: {}, stratUnits: {}, bravery: {}, doctrine: { playerA: { used: [], active: null }, playerB: { used: [], active: null } },
    shadow: {}, healed: {}, psy: {}, daily: {}, epic: {}, fight: null, snap: null,
    level: 1, cards: { playerA: [], playerB: [] }, scored: {}, swapped: {}, hold: null,
  };
}
window.TORRENT_AUTO = true; // [TORRENT] acerta sempre: passa logo a ferir
const ui = { confirm: null, over: null, dieMode: false };
const OTHER = { playerA: "playerB", playerB: "playerA" };
const FAC_COLOR = { "Space Marines": "#8a1518", "Orks": "#4a5522", "Tyranids": "#5e3a87" };
const M = () => state.game.mesa;
const T = () => turnIndex();
const act = () => state.game.activePlayerKey;
const opp = () => OTHER[act()];
const pname = pk => playerDisplayName(pk);

// ---------------------------------------------------------------------------
// Desfazer: guarda o estado de cada ecrã; nada é irreversível.
// ---------------------------------------------------------------------------
const undoStack = [];
let lastSer = null;
const serialize = () => JSON.stringify({ setup: state.setup, game: state.game, log: state.attackLog, cycle: state.cycle });
function undo() {
  if (ui.over) { ui.over = null; return render(); }
  if (ui.confirm) { ui.confirm = null; return render(); }
  if (!undoStack.length) return;
  lastSer = undoStack.pop();
  const s = JSON.parse(lastSer);
  Object.assign(state.setup, s.setup);
  state.game = s.game; state.attackLog = s.log; state.cycle = s.cycle;
  render();
}

// ---------------------------------------------------------------------------
// Unidades
// ---------------------------------------------------------------------------
const real = id => findRealUnit(id);
const ownerOf = u => ownerKeyOf(u);
const alive = u => !!u && totalLive(u) > 0;
const inReserve = u => !!M().reserves[u.id];
// Transportes (18): M().inside diz em que transporte vai cada unidade. Lá dentro não está na mesa.
const inside = u => { const t = u && M().inside[u.id]; return t ? real(t) : null; };
const offTable = u => inReserve(u) || !!inside(u);
const onTable = pk => unitsOf(pk).filter(u => alive(u) && !offTable(u));
const allOnTable = () => onTable("playerA").concat(onTable("playerB"));
const short = n => n.replace(/ with .*$/, "");
const mainDs = u => u.datasheetNames[u.datasheetNames.length - 1];
// Duas unidades iguais do mesmo jogador distinguem-se pelo líder ou por um número.
function uname(u) {
  const twins = unitsOf(ownerOf(u) || "playerA").filter(x => mainDs(x) === mainDs(u));
  const led = u.datasheetNames.length > 1 ? short(u.datasheetNames[0]) : "";
  const same = twins.filter(x => (x.datasheetNames.length > 1 ? short(x.datasheetNames[0]) : "") === led);
  return short(mainDs(u)) + (twins.length > 1 && led ? " (" + led + ")" : "") + (same.length > 1 ? " " + (same.findIndex(x => String(x.id) === String(u.id)) + 1) : "");
}
const usub = u => u.datasheetNames.length > 1 ? "com " + u.datasheetNames.slice(0, -1).map(short).join(" e ") : "";
const fullName = u => usub(u) ? uname(u).replace(/ \([^)]*\)/, "") + " " + usub(u) : uname(u);
const hasDs = (u, name) => alive(u) && !!datasheetLiveInUnit(u, name);
const unitWith = (pk, name) => onTable(pk).find(u => hasDs(u, name));
const facOf = pk => playerFactionLabel(state.setup[pk]);
const facColor = pk => FAC_COLOR[facOf(pk)] || "#8a1518";
const moveOf = u => (M().moves[T()] || {})[(inside(u) || u).id] || null; // lá dentro conta o move do transporte
const chargeOf = u => (M().charges[T()] || {})[u.id] || null;
const charged = u => { const c = chargeOf(u); return !!(c && c.ok); };
const acted = u => (state.game.actedByPhaseInstance[phaseInstanceKey()] || []).includes(String(u.id));
const enemiesOf = u => M().pairs.filter(p => p.includes(String(u.id))).map(p => real(p[0] === String(u.id) ? p[1] : p[0])).filter(alive);
const engaged = u => enemiesOf(u).length > 0;
function pair(a, b) {
  const x = String(a.id), y = String(b.id);
  if (!M().pairs.some(p => p.includes(x) && p.includes(y))) M().pairs.push([x, y]);
}
const transportOf = u => { const n = u.datasheetNames.find(x => (findDatasheet(library, x) || {}).transport); return n ? findDatasheet(library, n).transport : null; };
const riders = t => unitsOf(ownerOf(t)).filter(u => alive(u) && String(M().inside[u.id]) === String(t.id));
const seats = (u, cap) => u.groups.reduce((s, g) => s + ((findDatasheet(library, g.datasheetName) || {}).halfSeat ? Math.ceil(g.liveCount / 2) : g.liveCount * (cap.double.some(k => datasheetHasUnitKeyword(g.datasheetName, k)) ? 2 : 1)), 0);
const seatsUsed = t => riders(t).reduce((s, u) => s + seats(u, transportOf(t)), 0);
// Transportes do mesmo jogador onde esta unidade pode ir (tipo certo e lugares para todos).
function ridesFor(u) {
  if (inside(u) || !u.groups.every(g => datasheetHasUnitKeyword(g.datasheetName, "INFANTRY") && !datasheetHasUnitKeyword(g.datasheetName, "JUMP PACK"))) return [];
  return unitsOf(ownerOf(u)).filter(t => alive(t) && transportOf(t) && seatsUsed(t) + seats(u, transportOf(t)) <= transportOf(t).capacity);
}
function board(u, t) { unpair(u); delete M().reserves[u.id]; M().inside[u.id] = String(t.id); }
// Sair: charge diz se ainda pode declarar charge neste turno; null = saída tática (ainda vai mover).
function getOut(u, charge) {
  delete M().inside[u.id]; M().out[u.id] = T();
  if (charge !== null) (M().moves[T()] = M().moves[T()] || {})[u.id] = { k: "out", charge };
}
const outNow = u => M().out[u.id] === T();
function unpair(u) { M().pairs = M().pairs.filter(p => !p.includes(String(u.id))); }
// Limpa pares de unidades mortas ou em reserva e passa ao motor quem está engaged.
function tidy() {
  if (!M()) state.game.mesa = freshMesa();
  M().pairs = M().pairs.filter(p => p.every(id => { const u = real(id); return alive(u) && !offTable(u); }));
  // Transporte destruído (18.05): quem ia lá dentro sai de emergência. Se morreu na reserva, morrem com ele.
  unitsOf("playerA").concat(unitsOf("playerB")).filter(u => M().inside[u.id]).forEach(u => {
    const t = real(M().inside[u.id]);
    if (alive(t)) return;
    if (!t || !alive(u) || !M().started) { delete M().inside[u.id]; return; }
    getOut(u, false); u.battleshocked = true;
    ask({ kind: "hazard", id: u.id, title: "Saída de emergência", why: uname(t) + " foi destruído. Quem ia lá dentro sai agora, a 6\" dele, e fica battle-shocked. Quem não couber morre." });
  });
  ["playerA", "playerB"].forEach(pk => unitsOf(pk).forEach(u => { const e = enemiesOf(u)[0]; u.engagedWithUnitId = e ? e.id : null; }));
}

function armyDoctrine(pk) {
  const a = M().doctrine[pk].active;
  return a && T() < a.from + 2 ? a.name : null;
}
function doctrineOf(u) {
  if (u.faction !== "Space Marines") return null;
  const own = activeEffects(u).find(e => e.doctrine);
  return own ? own.doctrine : armyDoctrine(ownerOf(u));
}
function moveInches(u) {
  const live = u.groups.filter(g => g.liveCount > 0);
  return Math.min(...live.map(g => parseThreshold(g.stats.M) || 0)) - (u.disrupted ? 2 : 0);
}
const canAssault = u => doctrineOf(u) === "Devastator" || isRiledUp(u);
const isAssault = (u, w) => hasKeyword(w, "ASSAULT") || canAssault(u);
// Motivo para uma unidade não poder disparar agora (null = pode).
function noShoot(u) {
  const mv = moveOf(u), ws = weaponsForPhase(u, "shooting");
  if (!ws.length) return "Sem armas de tiro";
  if ((M().actions[T()] || {})[u.id] && !hasDs(u, "Intercessor Squad")) return "Fez uma ação";
  if (mv && mv.k === "fall" && doctrineOf(u) !== "Tactical") return "Recuou";
  if (mv && mv.k === "advance" && !ws.some(w => isAssault(u, w))) return "Avançou, sem [ASSAULT]";
  if (engaged(u) && !unitIsMV(u) && !ws.some(isCloseQuarters)) return "Engaged, sem [CLOSE-QUARTERS]";
  return null;
}
function noCharge(u) {
  const mv = moveOf(u);
  if (engaged(u)) return "Já está engaged";
  if ((M().actions[T()] || {})[u.id]) return "Fez uma ação";
  if (u.noChargeKey === state.game.round + "-" + act()) return "Moveu depois de disparar";
  if (mv && mv.k === "fall" && doctrineOf(u) !== "Tactical") return "Recuou";
  if (mv && mv.k === "advance" && doctrineOf(u) !== "Assault" && !isRiledUp(u)) return "Avançou";
  if (mv && mv.k === "out" && !mv.charge) return "Saiu do transporte";
  return null;
}

// Mortal wounds: primeiro quem não é CHARACTER (e já ferido), depois os outros.
function applyMW(u, n) {
  const isChar = g => g.key === "leader" || g.key === "support";
  const hurt = g => g.woundsRemainingOnCurrent < g.stats.W;
  let inst = Array(Math.max(0, n)).fill(1);
  u.groups.slice().sort((a, b) => (isChar(a) - isChar(b)) || (hurt(b) - hurt(a))).forEach(g => {
    if (!inst.length || g.liveCount <= 0) return;
    const r = resolveGroupDamage(g, [], inst);
    g.liveCount = r.liveAfter; g.woundsRemainingOnCurrent = r.woundsLeftAfter;
    inst = inst.slice(r.instancesConsumed);
  });
}
// Curar (02.02.04): primeiro modelos feridos; sem feridos, volta um modelo com 1 wound.
function heal(u, n) {
  for (let i = 0; i < n; i++) {
    const hurt = u.groups.find(g => g.liveCount > 0 && g.woundsRemainingOnCurrent < g.stats.W);
    if (hurt) { hurt.woundsRemainingOnCurrent += 1; continue; }
    const back = u.groups.slice().reverse().find(g => g.liveCount < g.initialCount);
    if (!back) return;
    back.liveCount += 1; back.woundsRemainingOnCurrent = 1;
  }
}

// ---------------------------------------------------------------------------
// Stratagems: 1 vez por fase por jogador e 1 por unidade por fase.
// ---------------------------------------------------------------------------
const stratKey = pk => phaseInstanceKey() + "-" + pk;
const learned = name => (NIVEL_STRAT[name] || 3) <= M().level;
const stratUsed = (pk, name) => (M().strat[stratKey(pk)] || []).includes(name);
const canStrat = (pk, name, cost) => learned(name) && state.setup[pk].cp >= cost && !stratUsed(pk, name);
const canTarget = u => !u.battleshocked && !(M().stratUnits[phaseInstanceKey()] || []).includes(String(u.id));
function useStrat(pk, name, cost, u) {
  state.setup[pk].cp = Math.max(0, state.setup[pk].cp - cost);
  (M().strat[stratKey(pk)] = M().strat[stratKey(pk)] || []).push(name);
  if (u) (M().stratUnits[phaseInstanceKey()] = M().stratUnits[phaseInstanceKey()] || []).push(String(u.id));
  M().notes.push(name + ": " + pname(pk) + " gastou " + cost + " CP" + (u ? " (" + uname(u) + ")." : "."));
}
const heroicCost = u => hasDs(u, "Von Ryan's Leapers") ? 0 : 1;
const canHero = u => learned("Heroic Intervention") && alive(u) && !offTable(u) && !engaged(u) && !u.battleshocked && !(moveOf(u) && moveOf(u).k === "out" && !moveOf(u).charge)
  && (!targetHasUnitKeyword(u, "VEHICLE") || targetHasUnitKeyword(u, "CHARACTER") || targetHasUnitKeyword(u, "WALKER"))
  && (hasDs(u, "Von Ryan's Leapers") || (canTarget(u) && canStrat(ownerOf(u), "Heroic Intervention", 1)));

// ---------------------------------------------------------------------------
// Peças de ecrã
// ---------------------------------------------------------------------------
const h = (tag, cls, text, kids) => el(tag, Object.assign({}, cls ? { class: cls } : null, text != null ? { text } : null), kids);
function btn(text, cls, fn, disabled) {
  const b = h("button", cls || "", text);
  b.type = "button"; b.disabled = !!disabled;
  b.onclick = () => { fn(); render(); };
  return b;
}
const row = (...kids) => h("div", "row", null, kids);
const stack = (...kids) => h("div", "stack", null, kids);
const panel = (...kids) => h("div", "panel", null, kids);
const photo = u => renderUnitPhoto(findDatasheet(library, typeof u === "string" ? u : mainDs(u)));
function uhead(u, extra) {
  return h("div", "uhead", null, [photo(u), h("div", "grow stack", null, [h("h2", "", fullName(u)), tagRow(u)]), extra]);
}
function tagsFor(u) {
  const t = [], mv = moveOf(u), mine = ownerOf(u) === act();
  if (u.battleshocked) t.push(["Battle-shocked", "bad"]);
  if (inReserve(u)) t.push(["Reserva", ""]);
  if (inside(u)) t.push(["Dentro do " + uname(inside(u)), "good"]);
  else if (transportOf(u) && riders(u).length) t.push(["Leva " + seatsUsed(u) + " de " + transportOf(u).capacity, ""]);
  if (engaged(u)) t.push(["Engaged", "warn"]);
  if (mine && mv && !inside(u)) t.push([{ out: "Saiu agora", still: "Parada", normal: "Moveu", advance: "Avançou", fall: "Recuou", ingress: "Entrou agora", jump: "Da Jump" }[mv.k], mv.k === "advance" || mv.k === "fall" ? "warn" : ""]);
  if (charged(u)) t.push(["Fez charge", "good"]);
  if ((M().actions[T()] || {})[u.id]) t.push(["Em ação", ""]);
  if (isRiledUp(u)) t.push(["Riled up", "good"]);
  if (u.disrupted) t.push(["−2\" mover e charge", "bad"]);
  if (u.suppressedBy) t.push(["−1 a acertar", "bad"]);
  activeEffects(u).forEach(e => t.push([e.name, "good"]));
  return t;
}
const tagRow = (u, more) => h("div", "tags", null, (more || []).concat(tagsFor(u)).map(([x, c]) => h("span", "tag " + c, x)));
function liveText(u) {
  const init = totalInitial(u);
  if (init === 1) { const g = u.groups[0]; return g.woundsRemainingOnCurrent + "/" + g.stats.W + " W"; }
  return totalLive(u) + "/" + init;
}
// Cartão grande para escolher uma unidade.
function tile(u, o) {
  o = o || {};
  const b = h("button", "tile" + (o.on ? " on" : "") + (o.done ? " done" : ""));
  b.type = "button";
  b.appendChild(photo(u));
  b.appendChild(h("div", "n", uname(u)));
  b.appendChild(h("div", "m", [liveText(u), usub(u)].filter(Boolean).join(" · ") + (o.meta ? " · " + o.meta : "")));
  const tr = tagRow(u, o.tags); if (tr.children.length) b.appendChild(tr);
  b.disabled = !!o.off;
  b.onclick = () => { o.pick(u); render(); };
  return b;
}
const tiles = list => h("div", "tiles", null, list);
function numPad(from, to, pick, o) {
  o = o || {};
  const n = h("div", "nums");
  for (let i = from; i <= to; i++) n.appendChild(btn(o.label && o.label[i] || String(i), (o.primary === i ? "primary" : "") + (o.label && o.label[i] ? " all" : ""), () => pick(i)));
  return n;
}
function yesNo(question, value, pick) {
  return h("div", "q", null, [h("span", "", question), h("div", "yn", null, [btn("Sim", value === true ? "on" : "", () => pick(true)), btn("Não", value === false ? "on" : "", () => pick(false))])]);
}
function reroll(pk) {
  const ok = canStrat(pk, "Command Re-roll", 1);
  return btn("Repetir um roll (1 CP)", "small quiet", () => useStrat(pk, "Command Re-roll", 1), !ok);
}
function vpPad(pk, why) {
  const add = n => state.game.score[pk].push({ id: nextId(), round: state.game.round, description: why, vp: n });
  return panel(row(h("h3", "", pname(pk)), h("span", "sec", scoreTotalFor(pk) + " VP")), h("div", "nums", null,
    [1, 2, 3, 4, 5, 10, -1].map(n => btn((n > 0 ? "+" : "−") + Math.abs(n), "", () => add(n)))));
}

// ---------------------------------------------------------------------------
// Missão: Take and Hold e cartas secundárias
// ---------------------------------------------------------------------------
const CAP_ROUND = 15, CAP_GAME = 45;
const kindSum = (pk, kind, round) => state.game.score[pk].filter(e => e.kind === kind && (!round || e.round === round)).reduce((t, e) => t + e.vp, 0);
function addVp(pk, kind, why, vp) {
  const n = Math.max(0, Math.min(vp, CAP_ROUND - kindSum(pk, kind, state.game.round), CAP_GAME - kindSum(pk, kind)));
  state.game.score[pk].push({ id: nextId(), round: state.game.round, description: why, vp: n, kind });
  return n;
}
const OUTRA = "Outra carta";
const card = name => SECUNDARIAS.find(c => c.name === name) || { name, when: "x", text: "Lê na carta o que é preciso e quando pontua.", vp: [1, 2, 3, 4, 5].map(v => ["", v]) };
function dropCard(pk, name) { M().cards[pk] = M().cards[pk].filter(x => x !== name); }
const vpText = ([l, v]) => (l ? l + ": " : "") + v + " VP";
const cardWhen = c => ({ x: "No fim de qualquer turno.", a: "No fim do teu turno.", o: "No fim do turno do adversário." })[c.when];
const cardInfo = c => stack(h("h3", "", c.name), h("span", "", c.text), h("span", "sec", cardWhen(c) + " " + (c.vp[0][0] ? c.vp.map(vpText).join(". ") + "." : "")));
// As cartas são as deles: tiram-nas do baralho, viradas para cima, e marcam aqui quais saíram.
function cardsPanel(pk) {
  const mine = M().cards[pk], names = SECUNDARIAS.map(c => c.name).concat(OUTRA, mine.includes(OUTRA) ? OUTRA + " (2)" : []);
  return panel(h("h2", "", "Secundárias de " + pname(pk)),
    h("p", "", "Tira " + (M().level > 1 ? "2 cartas" : "1 carta") + " do teu baralho no início de cada turno teu. As que ainda não cumpriste continuam contigo."),
    ...mine.map(n => cardInfo(card(n))),
    h("p", "sec", "Toca no nome da carta que saiu. Para a tirar daqui, toca outra vez."),
    h("div", "row", null, names.map(n => btn(n, "small" + (mine.includes(n) ? " on" : ""), () => { if (mine.includes(n)) dropCard(pk, n); else mine.push(n); }))));
}
// Que cartas se podem pontuar no fim deste turno.
const scorable = pk => M().cards[pk].map(card).filter(c => c.when === "x" || (c.when === "a" ? pk === act() : state.game.round >= 2 && (pk !== act() || (state.game.round === 5 && act() === secondPlayerKey()))));
function cardsScoring(pk) {
  const list = scorable(pk), waiting = M().cards[pk].filter(n => !list.some(c => c.name === n));
  if (!M().cards[pk].length) return pk === act() ? h("details", "", null, [h("summary", "", "Marcar uma secundária de " + pname(pk)), cardsPanel(pk)]) : null;
  const p = panel(h("h2", "", "Secundárias de " + pname(pk)));
  list.forEach(c => p.appendChild(stack(h("h3", "", c.name), h("span", "", c.text), h("div", "row", null, c.vp.map(([l, v]) => btn(vpText([l, v]), "", () => { const got = addVp(pk, "sec", c.name, v); dropCard(pk, c.name); M().notes.push(pname(pk) + ": " + c.name + ", " + got + " VP."); }))))));
  if (waiting.length) p.appendChild(h("p", "sec", "Ainda não é altura de pontuar: " + waiting.join(", ") + "."));
  if (pk === act() && M().level > 1) {
    const paid = M().scored[T() + "discard"];
    p.appendChild(row(h("span", "sec", paid ? "Já recebeste o CP dos descartes." : "Não a consegues fazer? Deita fora as que quiseres e ganhas 1 CP ao todo."), ...M().cards[pk].map(n => btn("Deitar fora " + n, "small quiet", () => { dropCard(pk, n); if (!paid) { state.setup[pk].cp += 1; M().scored[T() + "discard"] = true; } }))));
  }
  return p;
}
// Quando a primária dá pontos: "hold" conta objetivos, "more" é ter mais do que o adversário.
function primaryNow() {
  const n = state.game.round, end = M().step === "turn-end";
  if (M().step === "cmd-end" && n >= 2 && n <= 4) return "hold";
  if (end && n === 5) return "hold";
  return end && n <= 2 ? "more" : null;
}
const primaryDone = () => !!M().scored[T() + M().step];
const holdVp = (n, home) => 3 * n + (home ? 2 * (n - 1) : 0);
function primaryPanel() {
  const kind = primaryNow(), pk = act(); if (!kind) return null;
  const p = panel(h("h2", "", "Take and Hold: " + pname(pk)));
  const score = vp => { const got = addVp(pk, "pri", "Take and Hold", vp); M().scored[T() + M().step] = true; M().hold = null; M().notes.push(pname(pk) + ": Take and Hold, " + got + " VP" + (got < vp ? " (máximo de " + CAP_ROUND + " por ronda e " + CAP_GAME + " por jogo)." : ".")); };
  if (primaryDone()) p.appendChild(h("p", "", "Pontos marcados."));
  else if (kind === "more") p.appendChild(yesNo("Controlas mais objetivos do que " + pname(OTHER[pk]) + "? Vale 2 VP.", null, v => score(v ? 2 : 0)));
  else if (!M().hold) { p.appendChild(h("p", "", "Quantos objetivos controlas, a contar com o de tua casa?")); p.appendChild(numPad(0, 6, n => { if (n) M().hold = { n }; else score(0); })); }
  else {
    const n = M().hold.n;
    p.appendChild(h("p", "", (n === 1 ? "É" : "Um dos " + n + " é") + " o de tua casa?"));
    p.appendChild(h("div", "row even", null, [btn("Sim: " + holdVp(n, true) + " VP", "", () => score(holdVp(n, true))), btn("Não: " + holdVp(n, false) + " VP", "", () => score(holdVp(n, false)))]));
  }
  if (!primaryDone()) p.appendChild(h("p", "sec", kind === "hold" ? "3 VP por objetivo. Se tens o de casa, cada um dos outros vale mais 2." : "Um objetivo é de quem lá tiver mais OC somado."));
  return p;
}
const primaryPending = () => primaryNow() && !primaryDone() ? ["Falta marcar os pontos do Take and Hold."] : [];
const fixVp = () => h("details", "", null, [h("summary", "", "Corrigir pontos à mão"), vpPad("playerA", "Correção"), vpPad("playerB", "Correção")]);
const levelPicker = () => panel(h("h2", "", "Nível " + M().level), h("p", "", NIVEIS[M().level - 1].text), h("div", "nums", null, NIVEIS.map(x => btn(String(x.n), M().level === x.n ? "on" : "", () => { M().level = x.n; }))));

// ---------------------------------------------------------------------------
// Battle-shock
// ---------------------------------------------------------------------------
function shockRow(u, o) {
  o = o || {};
  const g = u.groups.reduce((b, x) => x.liveCount > (b ? b.liveCount : -1) ? x : b, null);
  const syn = synapseStatus(u, state.game.battleshockSynapse[u.id]);
  const need = (parseThreshold(g.stats.LD) || 7) + (o.mod || 0);
  const end = passed => {
    if (!passed) { u.battleshocked = true; if (M().actions[T()]) delete M().actions[T()][u.id]; }
    else if (o.cure) u.battleshocked = false;
    delete state.game.battleshockSynapse[u.id];
    if (o.onConfirm) o.onConfirm(passed);
  };
  const p = panel(uhead(u));
  if (o.why) p.appendChild(h("p", "", o.why));
  if (syn === null) p.appendChild(yesNo("Está a 6\" ou menos de um SYNAPSE amigo?", null, v => { state.game.battleshockSynapse[u.id] = v; }));
  else p.appendChild(h("div", "call", null, [h("div", "big", need + "+"), h("div", "txt", null, [h("div", "dice", "Lança " + (syn ? 3 : 2) + " dados e soma"), h("span", "sec", (syn ? "Synapse: 3D6. " : "") + (o.modText || ""))]),
    h("div", "row", null, [btn("Passou", "gold-b", () => end(true)), btn("Falhou", "primary", () => end(false))])]));
  if (o.bravery) p.appendChild(o.bravery);
  return p;
}
// O motor usa esta função nas abilities que obrigam a testar (Death Scream, Grisly Spectacle).
renderBattleshockRoll = (u, opts) => shockRow(real(u.id) || u, { mod: -(opts.rollPenalty || 0), onConfirm: opts.onConfirm });

// ---------------------------------------------------------------------------
// Perguntas em fila (M().queue): stratagems e abilities com vários passos.
// ---------------------------------------------------------------------------
const ask = p => M().queue.push(p);
const nextAsk = () => M().queue.shift();
const PICKS = {
  overwatch: id => { const u = real(id); useStrat(ownerOf(u), "Fire Overwatch", 1, u); M().snap = { id: String(id) }; state.cycle = emptyCycle(); state.cycle.attackerId = String(id); },
  ingress: id => { const u = real(id); useStrat(ownerOf(u), "Rapid Ingress", 1, u); delete M().reserves[id]; },
  smoke: id => { const u = real(id); useStrat(ownerOf(u), "Smokescreen", 1, u); addUnitEffect(u, { key: "smoke", name: "Smokescreen", from: T(), until: T() + 1, cover: true }); },
  motivation: (id, p) => { const u = real(id); u.battleshocked = false; addUnitEffect(u, { key: "motivation", name: "Intimidating Motivation", from: T(), until: T() + 2, riled: true }); M().daily["motivation" + state.game.round + p.pk] = true; },
  neural: id => { M().daily["neural" + T()] = true; ask({ kind: "shock", id, why: "Neural Disruption do Neurolictor." }); },
  explosives: (id, p) => { useStrat(p.pk, "Explosives", 1, real(p.from)); ask({ kind: "mw", id, title: "Rola 6 dados. Quantos 4+?", max: 6 }); },
  crush: (id, p) => {
    const u = real(p.from); useStrat(p.pk, "Crushing Impact", 1, u);
    const t = Math.max(...u.groups.filter(g => g.liveCount > 0).map(g => Number(g.stats.T)));
    ask({ kind: "mw", id, title: "Rola " + t + " dados. Quantos 5+? (conta até 6)", max: Math.min(6, t) });
    ask({ kind: "mw", id: p.from, title: "Nos mesmos dados, quantos 1? São mortal wounds em ti.", max: Math.min(6, t) });
  },
  neuroloid: (id, p) => { addUnitEffect(real(id), { key: "neuroloid", name: "Neuroloid", from: T(), until: T() + 2, synapse: true }); M().daily["neuroloid" + T()] = (M().daily["neuroloid" + T()] || 0) + 1; if (p.left > 1) ask(Object.assign({}, p, { left: p.left - 1, ids: p.ids.filter(x => x !== String(id)), skip: "Chega" })); },
  counter: id => { const u = real(id); useStrat(ownerOf(u), "Counteroffensive", 2, u); M().fight.forced = String(id); state.cycle = emptyCycle(); },
};
const pickAsk = (act2, title, list, extra) => ask(Object.assign({ kind: "pick", act: act2, title, ids: list.map(u => String(u.id)) }, extra || {}));
const PSY = {
  dome: { name: "Force Dome", text: "A unidade fica com InvSv 4+ até ao início do teu próximo turno.", run: u => addUnitEffect(u, { key: "dome", name: "Force Dome 4+", from: T(), until: T() + 2, inv: 4 }) },
  veil: { name: "Veil of Time", text: "O advance conta como 6.", run: u => setMove(u, "advance", { roll: 6 }) },
  jump: { name: "Da Jump", text: "A unidade vai para a reserva e ganha Deep Strike.", run: u => { unpair(u); M().reserves[u.id] = true; M().deep[u.id] = true; setMove(u, "jump"); M().daily["jump" + state.game.round + ownerOf(u)] = true; } },
  warpath: { name: "Warpath", text: "Nesta luta, os ataques melee repetem wound rolls de 1 e são [PSYCHIC].", run: u => addUnitEffect(u, { key: "warpath", name: "Warpath", from: T(), until: T() + 1 }) },
};
const psyKey = u => state.game.round + "-" + u.id;
const psyBtn = (u, k) => btn(PSY[k].name, "small", () => ask({ kind: "psy", id: u.id, ab: k }), !!M().psy[psyKey(u)]);

function queueView() {
  const p = M().queue[0], u = p.id != null ? real(p.id) : null;
  const cancel = btn(p.skip || "Cancelar", "quiet", nextAsk);
  if (u && !alive(u)) { nextAsk(); return M().queue.length ? queueView() : stepNow().view(); }
  if (p.kind === "pick") return stack(h("h1", "", p.title), p.note ? h("p", "sec", p.note) : null,
    tiles(p.ids.map(real).filter(alive).map(x => tile(x, { pick: () => { nextAsk(); PICKS[p.act](x.id, p); } }))), row(cancel));
  if (p.kind === "shock") return stack(h("h1", "", "Battle-shock"), shockRow(u, { why: p.why, mod: p.mod || 0, modText: p.modText, onConfirm: nextAsk }), p.opt ? row(btn("Está fora de alcance", "quiet", nextAsk)) : null);
  if (p.kind === "psy") { const a = PSY[p.ab]; const go = bad => { nextAsk(); M().psy[psyKey(u)] = true; if (bad) u.battleshocked = true; a.run(u); };
    return stack(h("h1", "", a.name), panel(uhead(u), h("p", "", a.text), h("div", "dice", "Lança 1 dado"), row(btn("Saiu 1: battle-shocked", "primary", () => go(true)), btn("Saiu 2 ou mais", "gold-b", () => go(false)))), row(cancel)); }
  if (p.kind === "hazard") { const n = totalLive(u), per = hazardousAllMV(u) ? 3 : 1;
    return stack(h("h1", "", p.title || "Fuga desesperada"), panel(uhead(u), p.why ? h("p", "", p.why) : null, h("div", "dice", "Lança " + n + (n === 1 ? " dado" : " dados")), h("p", "", "Quantos deram 1 ou 2? Cada um é " + per + " mortal wound" + (per > 1 ? "s." : ".")),
      numPad(0, n, k => { nextAsk(); applyMW(u, k * per); if (alive(u) && !u.battleshocked) ask({ kind: "shock", id: u.id, why: "Fuga desesperada sem estar battle-shocked: testa agora." }); }))); }
  const fnp = feelNoPainFor(u);
  return stack(h("h1", "", "Mortal wounds"), panel(uhead(u), h("div", "dice", p.title), fnp ? h("p", "gold", "Tem Feel No Pain " + thresholdText(fnp.value) + ": rola antes e conta só as que passaram.") : null, numPad(0, p.max, k => { nextAsk(); applyMW(u, k); })));
}

// ---------------------------------------------------------------------------
// Ataque: escolha de arma e alvo, com o que a app já sabe preenchido.
// ---------------------------------------------------------------------------
// M().uses guarda quantos modelos já usaram cada arma: a mesma arma pode ser
// dividida por alvos, e em combate cada modelo só luta com uma arma.
// Armas montadas: u.gear[ficha][escolha]. Fica também guardado neste aparelho, pela ordem da unidade no exército.
const GEAR_KEY = LOCAL_STORAGE_KEY + "_armas";
const gearMem = () => { try { return JSON.parse(localStorage.getItem(GEAR_KEY) || "{}") || {}; } catch (e) { return {}; } };
const gearSheets = u => u.datasheetNames.filter(n => EQUIPAMENTO[n]);
const gearModels = (u, n) => u.groups.filter(g => g.datasheetName === n).reduce((s, g) => s + g.initialCount, 0);
const gearSlot = (u, n, i) => {
  const s = EQUIPAMENTO[n][i], v = (((real(u.id) || u).gear || {})[n] || {})[i];
  return s.one ? (s.one[v] ? v : 0) : s.any ? (Array.isArray(v) ? v : s.base || []) : Math.min(Number(v) || 0, gearModels(u, n) - (gearHas(u, n, s.also) ? 1 : 0));
};
function gearHas(u, n, weapon) { return EQUIPAMENTO[n].some((s, i) => s.any && s.any.some(([l, ws]) => ws.includes(weapon) && gearSlot(u, n, i).includes(l))); }
function setGear(u, n, i, v) {
  const r = real(u.id), pk = ownerOf(r); r.gear = r.gear || {}; (r.gear[n] = r.gear[n] || {})[i] = v;
  const mem = gearMem(); mem[n + "#" + unitsOf(pk).filter(x => x.datasheetNames.includes(n)).indexOf(r)] = r.gear[n];
  try { localStorage.setItem(GEAR_KEY, JSON.stringify(mem)); } catch (e) { /* sem armazenamento: vale só para este jogo */ }
  if (String(state.cycle.attackerId) === String(u.id) && !state.cycle.step) state.cycle.weaponIdx = "";
}
// Quantos modelos têm a arma montada (null = a ficha não o limita).
function gearCap(u, w) {
  const n = w.sourceDatasheet, slots = EQUIPAMENTO[n]; if (!slots) return null;
  for (let i = 0; i < slots.length; i++) {
    const s = slots[i], v = gearSlot(u, n, i);
    if (s.n && w.name === s.n) return v;
    if (s.n && w.name === s.swap) return gearModels(u, n) - v - (gearHas(u, n, s.also) ? 1 : 0);
    const opts = s.one || s.any || [];
    if (opts.some(o => o[1].includes(w.name))) return opts.some((o, k) => (s.one ? k === v : v.includes(o[0])) && o[1].includes(w.name)) ? null : 0;
  }
  return null;
}
const gearPoints = u => gearSheets(u).reduce((t, n) => t + EQUIPAMENTO[n].reduce((x, s, i) => { const v = gearSlot(u, n, i); return x + (s.one ? s.one[v][2] || 0 : s.n ? v * s.pts : 0); }, 0), 0);
const gearText = u => { const l = [].concat(...gearSheets(u).map(n => [].concat(...EQUIPAMENTO[n].map((s, i) => { const v = gearSlot(u, n, i); return s.one ? (v ? [s.one[v][0]] : []) : s.any ? (s.base && v.join() === s.base.join() ? [] : v) : v ? [v + " " + s.n] : []; })))); return l.length ? "as de base, com " + l.join(", ") : "só as de base"; };
const mounted = (u, l) => l.filter(w => gearCap(u, w) !== 0);
const _ranged = rangedWeaponsFor, _melee = meleeWeaponsFor, _unitPoints = unitPointsFor, _addUnit = addUnitToPlayer;
rangedWeaponsFor = u => mounted(u, _ranged(u));
meleeWeaponsFor = u => mounted(u, _melee(u));
unitPointsFor = (p, u) => { const r = _unitPoints(p, u); return Object.assign({}, r, { points: r.points + gearPoints(u) }); };
addUnitToPlayer = (pk, ds, o) => {
  const before = unitsOf(pk).slice(), out = _addUnit(pk, ds, o), mem = gearMem();
  unitsOf(pk).filter(u => !before.includes(u)).forEach(u => gearSheets(u).forEach(n => { const m = mem[n + "#" + unitsOf(pk).filter(x => x.datasheetNames.includes(n)).indexOf(u)]; if (m) (u.gear = u.gear || {})[n] = JSON.parse(JSON.stringify(m)); }));
  return out;
};
const gearBtn = (u, back) => gearSheets(u).length ? btn("Armas montadas", "small", () => { ui.over = { kind: "gear", id: u.id, back }; }) : null;
const usesOf = id => M().uses[phaseInstanceKey() + "-" + id] || [];
const _maxSheet = maxModelsAttacking;
const _maxModels = (u, w) => { const c = gearCap(u, w), m = _maxSheet(u, w); return c === null ? m : Math.min(c, m); };
function availModels(u, w, extra) {
  const uses = usesOf(u.id).concat(extra || []), wid = weaponIdentity(w), keys = attackingGroupsFor(u, w).map(g => g.key);
  const same = uses.filter(x => x.wid === wid).reduce((s, x) => s + x.n, 0);
  let left = _maxModels(u, w) - same;
  if (hasKeyword(w, "ONE SHOT") && M().daily["shot" + u.id + wid]) return 0;
  if (w.range === "Melee" && !hasKeyword(w, "EXTRA ATTACKS")) {
    const busy = uses.filter(x => x.melee && x.keys.some(k => keys.includes(k))).reduce((s, x) => s + x.n, 0);
    left = Math.min(left, attackingGroupsFor(u, w).reduce((s, g) => s + g.liveCount, 0) - busy);
  }
  if (w.range !== "Melee" && !weaponSourceIsMV(w)) {
    const gs = attackingGroupsFor(u, w), live = gs.reduce((s, g) => s + g.liveCount, 0), start = gs.reduce((s, g) => s + g.initialCount, 0);
    left = Math.min(left, live - busyShooting(uses, w, keys));
    // Nos Boyz, 1 em cada 10 é o Nob: tem armas só dele e não tem as dos outros.
    if ((findDatasheet(library, w.sourceDatasheet).ranged_weapons || []).some(r => r.nob)) {
      const nobs = Math.max(1, Math.floor(start / 10));
      left = Math.min(left, (w.nob ? nobs : start - nobs) - busyShooting(uses.filter(x => !!x.nob === !!w.nob), w, keys));
    }
  }
  return Math.max(0, left);
}
// Quantos modelos desta ficha já não podem disparar a arma w. Cada modelo tem uma arma de tiro (as
// especiais substituem a normal), ou a pistola [CLOSE-QUARTERS] em vez dela (24.07). As armas com
// "additional" (Grenade launcher, Multi-busta dos Wartrakks) somam-se à normal, mas não à pistola.
function busyShooting(uses, w, keys) {
  const mine = uses.filter(x => !x.fight && x.keys.some(k => keys.includes(k))), sum = l => l.reduce((s, x) => s + x.n, 0);
  if (w.additional) return sum(mine.filter(x => x.cq));
  const main = sum(mine.filter(x => !x.add));
  return isCloseQuarters(w) ? Math.max(main, sum(mine.filter(x => x.add))) : main;
}
// O que a app sabe que é proibido fica bloqueado. No nível 4 só avisa: há stratagems do detachment, que a app não conhece, que abrem exceções.
const strict = () => M().level < 4;
const advBad = (u, w) => !M().snap && !!moveOf(u) && moveOf(u).k === "advance" && !isAssault(u, w);
// Ecrã de "não pode", com a saída para quando o que está marcado é que está errado.
function blocked(u, why, verb, leave) {
  const id = (inside(u) || u).id, foes = enemiesOf(u), act_ = (M().actions[T()] || {})[u.id];
  return stack(h("div", "notice", why + ": esta unidade não pode " + verb + " neste turno."),
    row(btn("Está bem", "primary", leave)),
    moveOf(u) || act_ || foes.length ? h("details", "", null, [h("summary", "", "Está mal marcado?"), row(
      moveOf(u) ? btn("Apagar o movimento", "small", () => { delete M().moves[T()][id]; }) : null,
      act_ ? btn("Apagar a ação", "small", () => { delete M().actions[T()][u.id]; }) : null,
      foes.length ? btn("Já não está em combate", "small", () => unpair(u)) : null)]) : null);
}
function whyBusy(u, w) {
  if (w.range === "Melee" || availModels(u, w) > 0) return null;
  const wid = weaponIdentity(w), keys = attackingGroupsFor(u, w).map(g => g.key), uses = usesOf(u.id);
  if (uses.filter(x => x.wid === wid).reduce((s, x) => s + x.n, 0) >= _maxModels(u, w)) return null; // já disparou: sai da lista
  if (hasKeyword(w, "ONE SHOT")) return "Já foi disparada. Só se usa 1 vez por batalha.";
  const pistol = isCloseQuarters(w) || uses.some(x => x.cq && x.keys.some(k => keys.includes(k)));
  return "Estes modelos já dispararam outra arma." + (pistol ? " Cada um usa a pistola ou as outras, não as duas." : "");
}
function useRecord(u, w, n) {
  return { wid: weaponIdentity(w), n: n > 0 ? n : 999, fight: w.range === "Melee", cq: isCloseQuarters(w), add: !!w.additional, nob: !!w.nob, melee: w.range === "Melee" && !hasKeyword(w, "EXTRA ATTACKS"), keys: attackingGroupsFor(u, w).map(g => g.key) };
}
maxModelsAttacking = (u, w) => availModels(u, w);
isWeaponUsed = (id, w) => { const u = findInstance(id); return !u || availModels(u, w) <= 0; };
const _markWeapon = markWeaponUsed;
markWeaponUsed = (id, w) => {
  _markWeapon(id, w);
  const k = phaseInstanceKey() + "-" + id, u = findInstance(id), c = state.cycle;
  (M().uses[k] = M().uses[k] || []).push(useRecord(u, w, c.modelsAttacking));
  if (hasKeyword(w, "ONE SHOT")) M().daily["shot" + id + weaponIdentity(w)] = true;
  if (M().snap && c.targetId) M().snap.target = String(c.targetId);
  if (state.game.phase === "fight" && M().fight && c.targetId) M().fight.hitBy[c.targetId] = String(id);
};
const _markActed = markUnitActedThisPhase;
markUnitActedThisPhase = id => {
  _markActed(id);
  if (M().snap) { M().snap = null; return; }
  const f = M().fight;
  if (state.game.phase === "fight" && f) {
    f.turn = OTHER[ownerOf(real(id))]; f.last = String(id); f.forced = null; f.pass = 0;
    if (f.back) { M().step = f.back; f.back = null; }
  }
};
const _synapse = synapseStatus;
synapseStatus = (u, a) => activeEffects(u).some(e => e.synapse) ? true : _synapse(u, a);
const _condKw = conditionalWeaponKeywords;
conditionalWeaponKeywords = (u, w, t) => {
  let r = _condKw(u, w, t);
  // Special-issue Optics (Eliminators): a escolha vale para todas as armas de tiro da unidade, neste turno.
  if (r && r.range !== "Melee" && !M().snap && M().daily[opticsKey(u)] === "cover") r = grantWeaponKeyword(r, "IGNORES COVER", null);
  return r && r.range === "Melee" && M().epic[phaseInstanceKey() + "-" + u.id] && datasheetHasUnitKeyword(r.sourceDatasheet, "CHARACTER") ? grantWeaponKeyword(r, "PRECISION", null) : r;
};
const opticsKey = u => "optics" + T() + "-" + u.id;
const nothing = () => h("span");
// Só o nome de quem pega nos dados: lê-se do outro lado da mesa.
renderRollerBadge = (role, name, why) => {
  const u = real(role === "defender" ? state.cycle.targetId : state.cycle.attackerId);
  const b = h("div", "roller-badge " + role, null, [h("span", "", u ? pname(ownerOf(u)) + " lança os dados" : name), why ? h("span", "sec", why) : null]);
  if (u) b.style.setProperty("--fac", facColor(ownerOf(u)));
  return b;
};
renderStratagemsCard = nothing; renderFightSequenceCard = nothing; renderOnceAbilitiesCard = () => null;

function endUnit(u) { markUnitActedThisPhase(u.id); state.cycle = emptyCycle(); }
function offersFor(u, phaseKey) {
  const pk = ownerOf(u), out = [];
  if (inside(u)) return out;
  if (phaseKey === "shooting" && !M().snap) {
    if (learned("Explosives") && targetHasUnitKeyword(u, "EXPLOSIVES") && !engaged(u) && !(moveOf(u) && ["advance", "fall"].includes(moveOf(u).k)) && canTarget(u))
      out.push(btn("Explosives (1 CP)", "small", () => pickAsk("explosives", "Que inimigo a 8\" e visível?", onTable(OTHER[pk]).filter(e => !engaged(e)), { from: u.id, pk }), !canStrat(pk, "Explosives", 1)));
    const bad = (u.battleshocked || engaged(u)) && !hasDs(u, "Intercessor Squad") && !(hasDs(u, "Boyz") && !u.battleshocked);
    if (!(M().actions[T()] || {})[u.id] && !bad && !(moveOf(u) && ["advance", "fall"].includes(moveOf(u).k)))
      out.push(btn("Faz uma ação", "small", () => { (M().actions[T()] = M().actions[T()] || {})[u.id] = true; if (!hasDs(u, "Intercessor Squad")) endUnit(u); }));
  }
  if (phaseKey === "fight") {
    if (learned("Epic Challenge") && targetHasUnitKeyword(u, "CHARACTER") && canTarget(u) && !M().epic[phaseInstanceKey() + "-" + u.id])
      out.push(btn("Epic Challenge (1 CP)", "small", () => { useStrat(pk, "Epic Challenge", 1, u); M().epic[phaseInstanceKey() + "-" + u.id] = true; }, !canStrat(pk, "Epic Challenge", 1)));
    if (hasDs(u, "Weirdboy")) out.push(psyBtn(u, "warpath"));
  }
  return out;
}
const covered = (t, w) => {
  if (t.groups.some(g => (findDatasheet(library, g.datasheetName) || {}).stealth && g.liveCount > 0)) return true;
  if (hasKeyword(w, "IGNORES COVER")) return false;
  return activeEffects(t).some(e => e.cover) ? true : null;
};
function targetsFor(u, w, phaseKey) {
  const foes = onTable(OTHER[ownerOf(u)]);
  if (M().snap && M().snap.target) return foes.filter(t => String(t.id) === M().snap.target); // 15.09: um só alvo para todas as armas
  const mine = enemiesOf(u);
  if (phaseKey === "fight") return mine.length ? mine : foes;
  return mine.length && !weaponSourceIsMV(w) ? mine : foes;
}
function wpnLine(w, phaseKey) {
  const s = h("span", "prof");
  [["A", w.A], [phaseKey === "fight" ? "WS" : "BS", toHitValue(w, phaseKey) || "auto"], ["S", w.S], ["AP", w.AP], ["D", w.D]].forEach(([k, v]) => { s.appendChild(h("i", "", k + " ")); s.appendChild(document.createTextNode(v)); });
  return s;
}
// Armas ligadas: as da mesma chave são "uma ou outra". Os modos da mesma arma, as opções que se trocam
// e, fora de MONSTER/VEHICLE, todas as armas de tiro (ou de combate) entre as quais cada modelo escolhe.
function linkKey(w) {
  const melee = w.range === "Melee";
  if (melee ? hasKeyword(w, "EXTRA ATTACKS") : w.additional || weaponSourceIsMV(w)) return weaponIdentity(w);
  return w.sourceDatasheet + (melee ? "|combate" : w.nob ? "|nob" : "|tiro");
}
function wpnBtn(u, w, i, phaseKey) {
  const c = state.cycle, on = String(c.weaponIdx) === String(i);
  const warn = phaseKey === "shooting" && advBad(u, w) ? "Avançou: esta arma não tem [ASSAULT]. " : "";
  const b = btn("", "wpn" + (on ? " on" : ""), () => { c.weaponIdx = on ? "" : String(i); c.rapidFireHalfRange = c.meltaHalfRange = c.blastCleaveModels = null; c.cover = null; });
  b.appendChild(h("span", "", w.name + (u.datasheetNames.length > 1 ? " (" + short(w.sourceDatasheet) + ")" : "")));
  b.appendChild(wpnLine(w, phaseKey));
  const kw = warn + (w.keywords || []).map(k => "[" + k + "]").join(" ");
  b.appendChild(h("span", "kw", [availModels(u, w) + (availModels(u, w) === 1 ? " modelo" : " modelos"), w.range !== "Melee" ? w.range : "", kw].filter(Boolean).join(" · ")));
  return b;
}
function weaponWords(ws) {
  const seen = {};
  ws.forEach(w => (w.keywords || []).forEach(k => {
    const base = Object.keys(PALAVRAS_ARMA).find(p => k === p || k.startsWith(p + " ") || k.startsWith(p + "-")) || (k === "PISTOL" ? "CLOSE-QUARTERS" : null); if (!base || seen[k]) return;
    const n = (k.match(/ (\d+)$/) || [])[1] || "1";
    seen[k] = PALAVRAS_ARMA[base].replace(/ X\b/g, " " + n).replace(/(\d+) ataque\b/, (m, x) => x + (x === "1" ? " ataque" : " ataques")).replace(/ 1 acertos/, " 1 acerto");
  }));
  const ks = Object.keys(seen); if (!ks.length) return h("span");
  return h("details", "", null, [h("summary", "", "O que quer dizer " + ks.slice(0, 2).map(k => "[" + k + "]").join(", ") + (ks.length > 2 ? "..." : "") + "?"), ...ks.map(k => h("p", "", null, [h("b", "gold", "[" + k + "] "), document.createTextNode(seen[k])]))]);
}
renderPicker = (instances, phaseKey) => {
  const c = state.cycle, u = c.attackerId ? real(c.attackerId) : null;
  if (!u) return h("div");
  const weapons = weaponsForPhase(findInstance(u.id), phaseKey);
  const free = weapons.map((w, i) => [w, i]).filter(([w]) => availModels(u, w) > 0 && !weaponBlockedReason(findInstance(u.id), w, phaseKey) && !(phaseKey === "shooting" && strict() && advBad(u, w)));
  if (free.length === 1) c.weaponIdx = String(free[0][1]);
  if (c.weaponIdx !== "" && !free.some(([, i]) => String(i) === String(c.weaponIdx))) c.weaponIdx = "";
  const fresh = !usesOf(u.id).length;
  const wrap = stack(uhead(u, h("div", "row", null, [
    fresh && !M().snap && !(M().fight && M().fight.forced) ? btn("Outra unidade", "small quiet", () => { state.cycle = emptyCycle(); }) : null,
    btn(fresh ? (phaseKey === "fight" ? "Não ataca" : "Não dispara") : "Terminar unidade", "small", () => endUnit(u))])));
  const off = c.weaponIdx === "" ? offersFor(u, phaseKey) : []; if (off.length) wrap.appendChild(h("div", "row", null, off));
  const why = phaseKey === "shooting" && !M().snap ? noShoot(u) : null;
  if (why && strict() && fresh) { wrap.appendChild(blocked(u, why, "disparar", () => { state.cycle = emptyCycle(); })); return wrap; }
  if (why) wrap.appendChild(h("div", "notice", why + ". Só dispara se houver uma regra que o permita."));
  if (!free.length) { wrap.appendChild(h("p", "", fresh ? "Esta unidade não tem armas para usar agora." : "Todas as armas desta unidade já foram usadas.")); wrap.appendChild(row(btn("Terminar unidade", "primary", () => endUnit(u)))); return wrap; }

  const optics = phaseKey === "shooting" && !M().snap && fresh && u.groups.map(g => findDatasheet(library, g.datasheetName)).find(d => d && d.optics);
  if (optics) {
    const pick = M().daily[opticsKey(u)], opt = (v, t) => btn(t, pick === v ? "on" : "", () => { M().daily[opticsKey(u)] = pick === v ? null : v; });
    wrap.appendChild(panel(h("h3", "", optics.optics + ": escolhe uma"), row(opt("cover", "Ignorar a cobertura"), opt("see", "Ver um alvo escondido 6\" mais longe"))));
  }
  if (c.weaponIdx === "") {
    wrap.appendChild(h("h3", "", "Com que arma?"));
    const main = {}; if (phaseKey === "shooting") free.forEach(([w]) => { if (!w.additional && !isCloseQuarters(w) && !weaponSourceIsMV(w) && availModels(u, w)) (main[w.sourceDatasheet] = main[w.sourceDatasheet] || new Set()).add(weaponIdentity(w)); });
    if (Object.values(main).some(x => x.size > 1)) wrap.appendChild(h("p", "sec", "Cada modelo só dispara a arma que tem na mão. Usa só as que as tuas miniaturas têm, e começa pelas especiais: a app desconta-as das outras."));
    else if (free.some(([w]) => w.wargear_note && !EQUIPAMENTO[w.sourceDatasheet])) wrap.appendChild(h("p", "sec", "Usa só as armas que a tua miniatura tem. As outras, deixa-as ficar."));
    const usable = free.map(([, i]) => i), shown = [], list = [];
    weapons.forEach((w, i) => {
      if (usable.includes(i)) { shown.push(w); list.push([w, wpnBtn(u, w, i, phaseKey)]); return; }
      const why = phaseKey !== "shooting" ? null : strict() && advBad(u, w) && availModels(u, w) > 0 ? "Avançou: esta arma não tem [ASSAULT]." : whyBusy(u, w); if (!why) return;
      const b = wpnBtn(u, w, i, phaseKey); b.disabled = true; b.querySelector(".kw").textContent = why; list.push([w, b]);
    });
    const keys = [...new Set(weapons.map(linkKey))].filter(k => weapons.filter(w => linkKey(w) === k).length > 1);
    const linked = keys.map(k => [keys.indexOf(k), list.filter(([w]) => linkKey(w) === k)]).filter(([, l]) => l.length > 1);
    linked.forEach(([n, l]) => {
      l.forEach(([, b]) => b.classList.add("lk" + n % 5));
      const many = Math.max(...l.map(([w]) => _maxModels(u, w))) > 1;
      wrap.appendChild(h("div", "lkbox", null, [h("p", "lkt", many ? "Cada modelo usa só uma destas" : "Usa só uma destas"), ...l.map(([, b]) => b)]));
    });
    const alone = list.filter(([w]) => !linked.some(([, l]) => l.some(([x]) => x === w)));
    if (alone.length) wrap.appendChild(h("div", "lkbox", null, [list.length > 1 ? h("p", "lkt", linked.length ? (alone.length > 1 ? "E também todas estas" : "E também esta") : "Pode usar todas, uma de cada vez") : null, ...alone.map(([, b]) => b)]));
    if (gearSheets(u).length) wrap.appendChild(row(h("span", "sec", "Falta uma arma, ou há uma a mais?"), gearBtn(real(u.id))));
    wrap.appendChild(weaponWords(shown));
    return wrap;
  }
  if (phaseKey === "shooting" && strict() && weapons.some(w => advBad(u, w))) wrap.appendChild(h("p", "sec", "Avançou: só dispara armas [ASSAULT]."));
  const base = weapons[c.weaponIdx];
  wrap.appendChild(wpnBtn(u, base, c.weaponIdx, phaseKey)); // tocar outra vez troca de arma
  const busyT = t => phaseKey === "shooting" && !unitIsMV(t) && enemiesOf(t).some(e => String(e.id) !== String(u.id)) && !enemiesOf(t).some(e => String(e.id) === String(u.id));
  const all = targetsFor(u, base, phaseKey), list = strict() ? all.filter(t => !busyT(t)) : all;
  if (list.length === 1) c.targetId = String(list[0].id);
  if (c.targetId && !list.some(t => String(t.id) === String(c.targetId))) c.targetId = "";
  if (!c.targetId) {
    wrap.appendChild(h("h3", "", "Contra quem?"));
    if (!list.length) wrap.appendChild(h("p", "", "Não há alvos possíveis: os inimigos estão em combate com outra unidade."));
    wrap.appendChild(tiles(list.concat(all.filter(t => !list.includes(t))).map(t => {
      const busy = busyT(t);
      return tile(t, { off: busy && strict(), done: busy, tags: busy ? [["Em combate: não pode ser alvo", "bad"]] : [], pick: () => { c.targetId = String(t.id); c.blastCleaveModels = null; c.cover = null; } });
    })));
    return wrap;
  }
  const t = real(c.targetId), w = conditionalWeaponKeywords(findInstance(u.id), base, findInstance(t.id));
  wrap.appendChild(tiles([tile(t, { on: true, meta: list.length > 1 ? "toca para trocar" : "", pick: () => { if (list.length > 1) c.targetId = ""; } })]));
  const q = panel();
  if (keywordValue(w, "RAPID FIRE") !== null) q.appendChild(yesNo("Rapid Fire: a metade do alcance ou menos?", c.rapidFireHalfRange, v => { c.rapidFireHalfRange = v; }));
  if (keywordValue(w, "MELTA") !== null) q.appendChild(yesNo("Melta: a metade do alcance ou menos?", c.meltaHalfRange, v => { c.meltaHalfRange = v; }));
  const wrath = phaseKey === "shooting" && !unitIsMV(t) ? (findDatasheet(library, w.sourceDatasheet) || {}).devWithin12 : null;
  const halfOpen = (keywordValue(w, "RAPID FIRE") !== null && c.rapidFireHalfRange === null) || (keywordValue(w, "MELTA") !== null && c.meltaHalfRange === null);
  const askWrath = !!wrath && !halfOpen && within12(w, Object.assign({}, c, { within12: null })) === null;
  if (askWrath) q.appendChild(yesNo(wrath + ": o alvo está a 12\" ou menos?", c.within12, v => { c.within12 = v; }));
  if (wrath && within12(w, c) === true) q.appendChild(h("p", "gold", wrath + ": tem [DEVASTATING WOUNDS]. Cada 6 ao ferir passa sem save."));
  if (keywordValue(w, "BLAST") !== null || keywordValue(w, "CLEAVE") !== null) c.blastCleaveModels = sizeAtStart(u, t);
  let cover = false;
  if (phaseKey === "shooting" && !M().snap && !hasKeyword(w, "TORRENT")) {
    cover = covered(t, w);
    if (cover === null) { q.appendChild(yesNo("O alvo está em cobertura?", c.cover == null ? null : c.cover, v => { c.cover = v; })); cover = c.cover == null ? null : c.cover; }
    else if (cover) q.appendChild(h("p", "gold", "O alvo tem cobertura: BS pior em 1, já contado."));
    q.appendChild(yesNo("Plunging fire (estás bem mais alto)?", !!c.plunge, v => { c.plunge = v; }));
  }
  const more = h("details", "", null, [h("summary", "", "Mais ataques por uma ability")]);
  const ctl = renderAdjustControl(c.abilityAttacksAdjust, v => { c.abilityAttacksAdjust = Math.max(-20, Math.min(20, v)); render(); });
  if (c.abilityAttacksAdjust) more.open = true;
  more.appendChild(ctl); q.appendChild(more);
  wrap.appendChild(q);
  const blast = phaseKey === "shooting" && hasKeyword(w, "BLAST") && engaged(t);
  if (blast) wrap.appendChild(h("div", "notice", "[BLAST] não pode ter como alvo uma unidade engaged."));
  wrap.appendChild(btn("Atacar", "primary", () => startAttack(u, t, w, phaseKey, cover), cover === null || !weaponPreCycleQuestionsAnswered(w, c) || (askWrath && c.within12 === null) || blast));
  return wrap;
};
function allocOrders(t) {
  const live = t.groups.filter(g => g.liveCount > 0), out = [];
  const perm = (left, done) => { if (!left.length) { if (allocOrderIsValid(done.map(g => g.key), live)) out.push(done.map(g => g.key)); return; } left.forEach((g, i) => perm(left.filter((_, j) => j !== i), done.concat([g]))); };
  perm(live, []);
  const dead = t.groups.filter(g => g.liveCount <= 0).map(g => g.key);
  return out.map(o => o.concat(dead));
}
// [BLAST] e [CLEAVE] contam os modelos que o alvo tinha quando a unidade escolheu os alvos (24.05), não os que sobram depois da 1.ª arma.
function sizeAtStart(u, t) {
  const k = phaseInstanceKey() + "-" + u.id;
  if (!usesOf(u.id).length || !M().sizes[k]) { M().sizes[k] = {}; onTable(OTHER[ownerOf(u)]).forEach(e => { M().sizes[k][e.id] = totalLive(e); }); }
  return M().sizes[k][t.id] || totalLive(t);
}
function startAttack(u, t, w, phaseKey, cover) {
  const o = state.cycle, c = state.cycle = emptyCycle(), mv = moveOf(u);
  ["attackerId", "weaponIdx", "targetId", "rapidFireHalfRange", "meltaHalfRange", "within12", "blastCleaveModels", "abilityAttacksAdjust"].forEach(k => { c[k] = o[k]; });
  c.step = 1; c.snap = !!M().snap;
  if (availModels(u, w) === 1) c.modelsAttacking = 1; // só há um com esta arma: não se pergunta
  const orders = allocOrders(t);
  c.allocOrder = orders.length === 1 ? orders[0] : null;
  if (phaseKey === "shooting") {
    if (!c.snap) c.bsAdjust = (cover ? -1 : 0) + (o.plunge ? 1 : 0);
    if (!c.snap && unitIsMV(t) && engaged(t) && !enemiesOf(t).some(e => String(e.id) === String(u.id))) c.hitAdjust = -1;
    c.heavyStationary = c.snap || engaged(u) || outNow(u) || (mv && ["advance", "fall", "ingress"].includes(mv.k)) ? false : (!mv || mv.k === "still") ? true : null;
  } else c.chargedThisTurn = charged(u);
  c.nodeLashWound = !!t.battleshocked;
}
renderAllocOrderPicker = (groups, onConfirm) => {
  const t = real(state.cycle.targetId);
  return stack(h("h3", "", "Quem perde wounds primeiro?"), ...allocOrders(t).map(o => {
    const b = h("button", "", o.map(k => t.groups.find(g => g.key === k)).filter(g => g.liveCount > 0).map(g => short(g.label)).join(", depois "));
    b.onclick = () => onConfirm(o); return b;
  }));
};

const ASK_TEXT = { hits: "Quantos acertaram?", wounds: "Quantos feriram?", sustained: "Quantos foram 6 naturais?", lethalhits: "Quantos foram 6 naturais?", critwounds: "Quantos foram críticos?", critmw: "Quantos foram 6 naturais?", fnp: "Quantas wounds evitou?", hazfnp: "Quantas wounds evitou?", hazardous: "Quantos deram 1 ou 2?" };
renderNumberStep = opts => {
  const c = state.cycle, max = typeof opts.max === "number" && isFinite(opts.max) ? Math.max(0, opts.max) : null;
  const card = panel(), dice = typeof opts.diceCount === "number" ? opts.diceCount : max;
  const save = opts.stepKey.indexOf("save") === 0, noSave = save && /falha/i.test(opts.bigNumber || "");
  // Pergunta-se quantos se salvaram; o motor continua a receber quantos falharam.
  const done = n => { c.diceRolls[opts.stepKey] = []; ui.dieMode = false; opts.onConfirm(save && !noSave ? max - n : n); };
  if (opts.roller) card.appendChild(renderRollerBadge(opts.roller, opts.rollerName));
  if (opts.threshold === null || !opts.rollsDice) card.appendChild(h("h2", "", opts.title));
  const q = opts.threshold === null || noSave ? "" : save ? "Quantos se salvaram?" : ASK_TEXT[opts.stepKey] || opts.title;
  if (opts.rollsDice) {
    const big = opts.bigNumber || (opts.threshold != null && opts.threshold <= 6 ? (opts.stepKey === "hazardous" ? "1–2" : opts.threshold + "+") : null);
    card.appendChild(h("div", "call", null, [big ? h("div", "big", noSave ? "Sem save" : big) : null, h("div", "txt", null, [h("div", "dice", noSave ? "Não lances: falham todos" : "Lança " + dice + (dice === 1 ? " dado" : " dados")), opts.explainLine ? h("span", "sec", opts.explainLine) : null])]));
  }
  const chips = (opts.bonusChips || []).slice();
  if (chips.length) card.appendChild(h("div", "chips", null, chips.map(x => h("span", "chip", x))));
  if (opts.warning) card.appendChild(h("div", "notice", opts.warning));
  if (q) card.appendChild(h("h2", "", q));
  if (ui.dieMode && opts.threshold !== null && opts.rollsDice) {
    const rolls = c.diceRolls[opts.stepKey] || (c.diceRolls[opts.stepKey] = []);
    const hit = r => opts.invertThreshold && !save ? r < opts.threshold : r >= opts.threshold, k = rolls.filter(hit).length;
    card.appendChild(numPad(1, 6, n => { if (max === null || rolls.length < max) rolls.push(n); }));
    card.appendChild(row(h("span", "", rolls.length + " de " + max + " dados: " + k), btn("Confirmar " + k, "primary", () => done(k), save && rolls.length < max), btn("Escolher o total", "quiet small", () => { ui.dieMode = false; })));
  } else if (noSave) card.appendChild(row(btn("Continuar", "primary", () => done(max))));
  else if (max !== null && max <= 40) {
    const from = opts.stepKey === "attacksroll" ? Math.min(dice, max) : 0;
    const all = opts.stepKey === "modelsattacking";
    card.appendChild(numPad(all ? 1 : from, max, done, all ? { label: { [max]: max === 1 ? "1" : "Todos: " + max }, primary: max } : null));
  } else {
    const inp = h("input"); inp.type = "number"; inp.min = 0; if (max !== null) inp.max = max; inp.placeholder = max !== null ? "0 a " + max : "";
    card.appendChild(row(inp, btn("Confirmar", "primary", () => done(Math.max(0, Math.min(max === null ? 999 : max, parseInt(inp.value) || 0))))));
  }
  const adjusts = opts.adjusts || (opts.adjust ? [Object.assign({ label: "Ajuste" }, opts.adjust)] : []);
  const foot = row();
  if (opts.rollsDice) foot.appendChild(reroll(opts.roller === "defender" ? OTHER[ownerOf(real(c.attackerId))] : ownerOf(real(c.attackerId))));
  if (opts.rollsDice && opts.threshold !== null && max > 0 && !ui.dieMode) foot.appendChild(btn("Contar dado a dado", "quiet small", () => { ui.dieMode = true; }));
  if (foot.children.length) card.appendChild(foot);
  if (adjusts.length || opts.hint) {
    const d = h("details", "", null, [h("summary", "", "Ajustes e explicação")]);
    d.open = adjusts.some(a => a.value) || !!ui.adjOpen;
    d.ontoggle = () => { ui.adjOpen = d.open; };
    adjusts.forEach(a => d.appendChild(h("div", "adj", null, [h("span", "", a.label.replace(/:$/, "")), h("div", "ctl", null, [btn("−", "", () => a.onChange((a.value || 0) - 1)), h("b", "", (a.value > 0 ? "+" : "") + (a.value || 0)), btn("+", "", () => a.onChange((a.value || 0) + 1))])])));
    if (opts.hint) d.appendChild(h("p", "sec", opts.hint));
    card.appendChild(d);
  }
  return card;
};

// Adapta os ecrãs que vêm do motor: listas viram botões, sem emojis, e o topo diz quem ataca quem.
function dress(wrap, phaseKey) {
  const c = state.cycle;
  wrap.classList.add("stack");
  const reset = [...wrap.querySelectorAll("button")].find(b => b.textContent === "reiniciar");
  if (reset) {
    const banner = reset.parentElement, notes = [...banner.children].filter(x => x.tagName === "DIV").map(x => x.textContent);
    const a = real(c.attackerId), t = real(c.targetId), w = weaponsForPhase(findInstance(a.id), phaseKey)[c.weaponIdx];
    const head = stack(h("div", "vs", null, [h("span", "", uname(a)), h("span", "sec", (w ? w.name : "") + " contra"), h("span", "", uname(t))]));
    if (c.snap) head.appendChild(h("div", "notice", "Overwatch: só acerta com 6 natural, até 24\" e a um alvo visível. Sem rerolls nos hits. Esses 6 não são critical hits: [LETHAL HITS] e [SUSTAINED HITS] não contam. Todas as armas disparam ao mesmo alvo."));
    if (notes.length) head.appendChild(h("details", "", null, [h("summary", "", "Regras desta arma"), ...notes.map(n => h("p", "sec", n))]));
    banner.replaceWith(head);
  }
  wrap.querySelectorAll("select").forEach(sel => {
    const box = h("div", "row even");
    [...sel.options].filter(o => o.value !== "").forEach(o => {
      const b = h("button", o.selected && sel.selectedIndex > 0 ? "on" : "", o.textContent);
      b.type = "button"; b.onclick = () => { sel.value = o.value; sel.dispatchEvent(new Event("change")); };
      box.appendChild(b);
    });
    sel.style.display = "none"; sel.after(box);
  });
  wrap.querySelectorAll("input[type=number][max]").forEach(inp => {
    if (inp.closest(".panel") || Number(inp.max) > 20) return;
    const box = h("div", "nums");
    for (let i = Number(inp.min || 0); i <= Number(inp.max); i++) {
      const b = h("button", String(i) === String(inp.value) ? "on" : "", String(i)); b.type = "button";
      b.onclick = () => { inp.value = i; inp.dispatchEvent(new Event("input")); box.querySelectorAll("button").forEach(x => x.classList.toggle("on", x === b)); };
      box.appendChild(b);
    }
    inp.style.display = "none"; inp.after(box);
  });
  const all = [...wrap.querySelectorAll("button")];
  const end = all.find(b => /^Confirmar e terminar esta unidade/.test(b.textContent)), again = all.find(b => /^Confirmar e resolver outro/.test(b.textContent));
  if (end && again) {
    const u = findInstance(c.attackerId), cur = weaponsForPhase(u, phaseKey)[c.weaponIdx], ex = [useRecord(u, cur, c.modelsAttacking)];
    const more = weaponsForPhase(u, phaseKey).some(w => availModels(u, w, ex) > 0 && !weaponBlockedReason(u, w, phaseKey));
    if (more) { again.textContent = "Confirmar e atacar com outra arma"; again.className = "primary"; end.textContent = "Confirmar e terminar a unidade"; end.className = ""; end.before(again); }
    else { end.textContent = "Confirmar"; again.style.display = "none"; }
    [...end.parentElement.children].filter(x => /Armas já resolvidas/.test(x.textContent)).forEach(x => x.remove());
  }
  const walk = document.createTreeWalker(wrap, 4), nodes = [];
  while (walk.nextNode()) nodes.push(walk.currentNode);
  nodes.forEach(n => { n.textContent = n.textContent.replace(/[\p{Extended_Pictographic}\uFE0F]+\s?/gu, "").replace(/ →$/, ""); });
  return wrap;
}
const attackView = phaseKey => dress(renderAttackCycle(phaseKey), phaseKey);

// ---------------------------------------------------------------------------
// Fight phase: quem luta a seguir (12.04) e o contra-ataque.
// ---------------------------------------------------------------------------
const canFight = u => alive(u) && !offTable(u) && !acted(u) && (engaged(u) || charged(u) || M().fight.start.includes(String(u.id)));
const fightsFirst = u => charged(u) || u.datasheetNames.some(n => (findDatasheet(library, n) || {}).fightsFirst && datasheetLiveInUnit(u, n));
function nextFight() {
  const f = M().fight;
  if (!f || f.over) return null;
  if (f.forced && canFight(real(f.forced))) return { pk: ownerOf(real(f.forced)), pool: [real(f.forced)], first: true, waiting: [] };
  const all = allOnTable().filter(canFight);
  if (!all.length) return null;
  const ff = all.filter(fightsFirst), pool = ff.length ? ff : all;
  const pk = pool.some(u => ownerOf(u) === f.turn) ? f.turn : OTHER[f.turn];
  const hit = u => f.hitBy[u.id] ? 0 : 1;
  const mine = pool.filter(u => ownerOf(u) === pk).sort((a, b) => hit(a) - hit(b));
  return { pk, pool: mine, first: ff.length > 0, waiting: all.filter(u => !mine.includes(u)) };
}
function fightView() {
  const nx = nextFight(), f = M().fight, c = state.cycle;
  if (!nx) return stack(h("p", "", "Todas as unidades que podiam lutar já lutaram."));
  if (c.attackerId && !nx.pool.some(u => String(u.id) === String(c.attackerId))) state.cycle = emptyCycle();
  if (state.cycle.attackerId) return attackView("fight");
  const counters = nx.pool.filter(u => f.hitBy[u.id]), out = stack();
  const last = f.last ? real(f.last) : null;
  // Counteroffensive: só na Fight phase do adversário, logo depois de uma unidade dele lutar.
  if (last && ownerOf(last) === act() && nx.pk === act() && !f.forced) {
    const list = allOnTable().filter(u => ownerOf(u) === opp() && canFight(u) && canTarget(u));
    if (list.length && canStrat(opp(), "Counteroffensive", 2)) out.appendChild(h("div", "notice", null, [row(h("span", "", pname(opp()) + " pode interromper e lutar já."), btn("Counteroffensive (2 CP)", "small", () => pickAsk("counter", "Que unidade luta já?", list)))]));
  }
  if (counters.length) out.appendChild(h("div", "counter", null, [h("h1", "", "Contra-ataque: " + pname(nx.pk)),
    h("p", "", counters.map(u => uname(u) + " foi atacada por " + uname(real(f.hitBy[u.id]))).join(". ") + ". Agora luta de volta.")]));
  else out.appendChild(h("h2", "", pname(nx.pk) + ": escolhe quem luta" + (nx.first ? " (Fights First)" : "")));
  out.appendChild(tiles(nx.pool.map(u => tile(u, { tags: f.hitBy[u.id] ? [["Contra-ataque", "warn"]] : [], meta: enemiesOf(u).length ? "contra " + enemiesOf(u).map(uname).join(", ") : "", pick: () => { state.cycle = emptyCycle(); state.cycle.attackerId = String(u.id); } }))));
  if (nx.waiting.length) out.appendChild(h("p", "sec", "Ainda vão lutar: " + nx.waiting.map(u => uname(u) + " (" + pname(ownerOf(u)) + (f.hitBy[u.id] ? ", contra-ataque" : "") + ")").join(", ") + "."));
  if (!nx.pool.some(engaged)) out.appendChild(row(h("span", "sec", "Sem inimigos engaged: faz mais um pile-in (overrun) ou passa, se estão todos a mais de 5\"."),
    btn("Passar", "small", () => { f.pass++; if (f.pass > 1 || !nx.waiting.some(u => ownerOf(u) !== nx.pk)) f.over = true; f.turn = OTHER[nx.pk]; })));
  return out;
}
// Quem está engaged com quem: a app não vê a mesa, por isso corrige-se aqui.
function pairsEditor() {
  const p = panel(h("h3", "", "Quem está engaged com quem"));
  if (!M().pairs.length) p.appendChild(h("p", "sec", "Ninguém."));
  M().pairs.slice().forEach(x => p.appendChild(h("div", "q", null, [h("span", "", uname(real(x[0])) + " com " + uname(real(x[1]))), btn("Separar", "small quiet", () => { M().pairs = M().pairs.filter(y => y[0] !== x[0] || y[1] !== x[1]); })])));
  if (!M().sel || M().sel.kind !== "pair") p.appendChild(row(btn("Juntar duas unidades", "small", () => { M().sel = { kind: "pair", a: null }; })));
  else {
    const a = M().sel.a ? real(M().sel.a) : null;
    p.appendChild(h("p", "", a ? uname(a) + " ficou engaged com quem?" : "Que unidade de " + pname(act()) + "?"));
    p.appendChild(tiles(onTable(a ? opp() : act()).map(u => tile(u, { pick: () => { if (!a) M().sel.a = String(u.id); else { pair(a, u); M().sel = null; } } }))));
    p.appendChild(row(btn("Cancelar", "small quiet", () => { M().sel = null; })));
  }
  return p;
}

// ---------------------------------------------------------------------------
// Movimento e charge
// ---------------------------------------------------------------------------
function setMove(u, k, o) {
  (M().moves[T()] = M().moves[T()] || {})[u.id] = Object.assign({ k }, o || {});
  if (k === "fall") unpair(u);
  M().sel = null;
}
// Sair do transporte (18.04 e 18.06): o que se pode fazer depende do que o transporte já fez neste turno.
function exitPanel(u, back) {
  const t = inside(u), cap = transportOf(t), mv = moveOf(t), k = mv ? mv.k : "still", n = uname(t);
  const p = panel(uhead(u, back)), say = x => p.appendChild(h("p", "", x));
  const out = (label, charge, more) => btn(label, "gold-b", () => { getOut(u, charge); M().sel = charge === null ? { kind: "move", id: String(u.id) } : null; if (more) more(); });
  if (inReserve(t)) say(n + " ainda está na reserva.");
  else if (M().boarded[u.id] === T()) say("Entrou neste turno: só pode sair no próximo.");
  else if (k === "advance" || k === "fall") say(n + (k === "advance" ? " avançou" : " recuou") + " neste turno: ninguém pode sair.");
  else if (k === "normal" && cap.ramp) { say("Assault Ramp: põe a unidade toda a 3\" do " + n + ". Já não anda mais, mas pode disparar e fazer charge."); p.appendChild(row(out("Sai agora", true))); }
  else if (k !== "still") { say(n + " já se mexeu: põe a unidade toda a 3\" dele. Já não anda mais nem faz charge neste turno, mas pode disparar."); p.appendChild(row(out("Sai agora", false))); }
  else {
    say(n + " ainda não se mexeu: põe a unidade toda a 3\" dele, longe dos inimigos. Depois anda ou avança normalmente, e pode fazer charge.");
    p.appendChild(row(out("Sai e depois move", null)));
    if (cap.ramp) p.appendChild(h("p", "sec", "Também podes mexer primeiro o " + n + ": saem no fim do move e ainda podem fazer charge."));
    const f = h("details", "", null, [h("summary", "", "Não cabem a 3\"?"), h("p", "", "Põe-na a 6\", mesmo encostada a um inimigo que esteja a combater o " + n + ". Fica battle-shocked, não faz charge, e lanças 1 dado por modelo."),
      row(btn("Sai a 6\"", "", () => { getOut(u, false); u.battleshocked = true; M().sel = null; ask({ kind: "hazard", id: u.id, title: "Saída em combate" }); }))]);
    p.appendChild(f);
  }
  return p;
}
function moveView() {
  const pk = act(), list = onTable(pk), s = M().sel && M().sel.kind === "move" ? real(M().sel.id) : null;
  if (!s) {
    const left = list.filter(u => !moveOf(u));
    return stack(h("p", "", left.length ? "Toca numa unidade e diz o que ela fez." : "Todas as unidades estão marcadas."),
      tiles(left.concat(list.filter(u => moveOf(u))).map(u => tile(u, { done: !!moveOf(u), meta: moveInches(u) + "\"", pick: () => { M().sel = { kind: "move", id: String(u.id) }; } }))),
      ...list.filter(t => riders(t).length).map(t => stack(h("h3", "", "Dentro do " + uname(t)), tiles(riders(t).map(u => tile(u, { meta: "toca para sair", pick: () => { M().sel = { kind: "move", id: String(u.id) }; } }))))),
      left.length > 1 ? row(btn("As restantes ficam paradas", "quiet", () => left.forEach(u => setMove(u, "still")))) : null);
  }
  if (inside(s)) return stack(exitPanel(s, btn("Outra unidade", "small quiet", () => { M().sel = null; })));
  const m = moveInches(s), p = panel(uhead(s, btn("Outra unidade", "small quiet", () => { M().sel = null; })));
  if (M().sel.adv) {
    p.appendChild(h("div", "dice", "Lança 1 dado para avançar"));
    p.appendChild(numPad(1, 6, n => setMove(s, "advance", { roll: n }), { label: null }));
    const r = row(reroll(pk));
    if (s.faction === "Orks") r.appendChild(h("span", "gold", "Waaagh!: podes repetir o dado de graça."));
    if (hasDs(s, "Librarian")) r.appendChild(psyBtn(s, "veil"));
    p.appendChild(r);
    p.appendChild(h("p", "sec", "Move " + m + "\" mais o dado. " + (canAssault(s) ? "Pode disparar na mesma. " : "Só dispara armas [ASSAULT]. ") + (doctrineOf(s) === "Assault" || isRiledUp(s) ? "Pode fazer charge." : "Não pode fazer charge.")));
    return stack(p);
  }
  if (engaged(s)) {
    p.appendChild(h("p", "", "Está engaged com " + enemiesOf(s).map(uname).join(", ") + "."));
    p.appendChild(row(btn("Fica", "", () => setMove(s, "still")), btn("Retirada ordenada, " + m + "\"", "", () => setMove(s, "fall", { mode: "ordered" }), s.battleshocked), btn("Fuga desesperada", "", () => { setMove(s, "fall", { mode: "desperate" }); ask({ kind: "hazard", id: s.id }); })));
    p.appendChild(h("p", "sec", (s.battleshocked ? "Battle-shocked: só pode fazer fuga desesperada. " : "") + (doctrineOf(s) === "Tactical" ? "Tactical Doctrine: depois de recuar ainda dispara e faz charge." : "Depois de recuar não dispara, não faz charge nem ações.")));
  } else p.appendChild(h("div", "row even", null, [btn("Parada", "", () => setMove(s, "still")), btn("Move " + m + "\"", "", () => setMove(s, "normal")), btn("Avança " + m + "\" + D6", "", () => { M().sel.adv = true; })]));
  const mvd = moveOf(s), cars = engaged(s) || outNow(s) || (mvd && !["still", "normal", "advance", "fall"].includes(mvd.k)) ? [] : ridesFor(s).filter(t => !inReserve(t));
  if (cars.length) p.appendChild(stack(h("p", "sec", "Se acabar o move com todos os modelos a 3\" do transporte, pode entrar. Se avançar, marca primeiro o avanço."),
    h("div", "row", null, cars.map(t => btn("Move e entra no " + uname(t) + " (" + (transportOf(t).capacity - seatsUsed(t)) + " lugares livres)", "", () => { if (!mvd || mvd.k === "still") setMove(s, "normal"); M().sel = null; board(s, t); M().boarded[s.id] = T(); })))));
  if (transportOf(s) && riders(s).length) p.appendChild(h("p", "gold", "Leva lá dentro: " + riders(s).map(uname).join(", ") + ". Se avançar ou recuar, ninguém pode sair neste turno."));
  const last = moveOf(s); if (last && last.roll) p.appendChild(h("p", "gold", "Avançou " + (m + last.roll) + "\" (" + m + " + " + last.roll + ")."));
  const ab = [];
  if (hasDs(s, "Librarian")) ab.push(psyBtn(s, "dome"));
  if (hasDs(s, "Weirdboy") && !M().daily["jump" + state.game.round + pk]) ab.push(psyBtn(s, "jump"));
  const boss = ["Warboss", "Nazdreg"].find(n => hasDs(s, n));
  if (boss && !M().daily["motivation" + state.game.round + pk]) ab.push(btn("Intimidating Motivation", "small", () => pickAsk("motivation", "Que unidade a 6\" do " + boss + "?", list, { pk, note: "Deixa de estar battle-shocked e fica riled up até ao início do teu próximo turno." })));
  if (ab.length) { p.appendChild(h("h3", "", "Abilities no movimento")); p.appendChild(h("div", "row", null, ab)); }
  return stack(p);
}
const chargeMod = u => (hasDs(u, "Bannernob") ? 1 : 0) - (u.disrupted ? 2 : 0);
function chargePanel(u) {
  const s = M().sel, pk = ownerOf(u), mod = chargeMod(u);
  const p = panel(uhead(u, btn("Outra unidade", "small quiet", () => { M().sel = null; })));
  const why = s.hero ? null : noCharge(u);
  if (why && strict()) { p.appendChild(blocked(u, why, "fazer charge", () => { M().sel = null; })); return stack(p); }
  if (why) p.appendChild(h("div", "notice", why + ". Só faz charge se houver uma regra que o permita."));
  if (s.roll == null) {
    p.appendChild(h("div", "dice", "Lança 2 dados e soma"));
    p.appendChild(numPad(2, 12, n => { let r = Math.min(12, Math.max(0, n + mod)); if (s.hero === "fray") r = Math.min(6, r); s.roll = r; }));
    const chips = []; if (hasDs(u, "Bannernob")) chips.push("Waaagh! Banner: +1, a app soma"); if (u.disrupted) chips.push("Disruption: −2, a app desconta"); if (s.hero === "fray") chips.push("Into the Fray: conta no máximo 6");
    if (chips.length) p.appendChild(h("div", "chips", null, chips.map(x => h("span", "chip", x))));
    p.appendChild(row(reroll(pk)));
    return stack(p);
  }
  p.appendChild(h("div", "call", null, [h("div", "big", s.roll + "\""), h("div", "txt", null, [h("h2", "", "Que inimigos alcança?"), h("span", "sec", s.hero === "leap" ? "Só unidades que fizeram charge nesta fase." : "Tem de acabar engaged com todos os que escolheres.")])]));
  const foes = onTable(OTHER[pk]).filter(e => s.hero !== "leap" || charged(e));
  p.appendChild(tiles(foes.map(e => { const id = String(e.id), on = s.targets.includes(id); return tile(e, { on, pick: () => { s.targets = on ? s.targets.filter(x => x !== id) : s.targets.concat([id]); } }); })));
  const end = ok => {
    (M().charges[T()] = M().charges[T()] || {})[u.id] = { ok, roll: s.roll, targets: s.targets };
    M().sel = null;
    if (!ok) return;
    s.targets.forEach(id => pair(u, real(id)));
    M().notes.push(uname(u) + " fez charge: luta primeiro (Fights First).");
    if (!s.hero && unitIsMV(u) && canTarget(u) && canStrat(pk, "Crushing Impact", 1)) pickAsk("crush", "Crushing Impact (1 CP): contra quem?", s.targets.map(real), { from: u.id, pk, skip: "Não usar" });
  };
  p.appendChild(h("div", "row even", null, [btn("Chegou", "gold-b", () => end(true), !s.targets.length), btn("Não chegou", "", () => end(false))]));
  return stack(p);
}
function chargeView() {
  if (M().sel && M().sel.kind === "charge") return chargePanel(real(M().sel.id));
  const list = onTable(act()), ok = u => !noCharge(u) && !chargeOf(u);
  return stack(h("p", "", list.some(ok) ? "Que unidade declara charge?" : "Nenhuma unidade pode fazer charge."),
    tiles(list.slice().sort((a, b) => ok(b) - ok(a)).map(u => tile(u, { done: !ok(u), tags: chargeOf(u) && !chargeOf(u).ok ? [["Falhou", ""]] : noCharge(u) && !charged(u) ? [[noCharge(u), ""]] : [], pick: () => { if (!chargeOf(u)) M().sel = { kind: "charge", id: String(u.id), roll: null, targets: [] }; } }))));
}

// ---------------------------------------------------------------------------
// Os passos do turno
// ---------------------------------------------------------------------------
function stratOffer(pk, name, text, list, title, actName, extra) {
  const s = ESTRATAGEMAS.find(x => x.name === name);
  return panel(row(h("h2", "", name), h("span", "sec", pname(pk) + ", " + s.cost + " CP")), h("p", "", text || s.effect),
    row(btn("Usar", "gold-b", () => pickAsk(actName, title, list, extra), !list.length || !canStrat(pk, name, s.cost))));
}
const pilers = () => onTable(opp()).filter(t => (transportOf(t) || {}).pilin).flatMap(riders);
// Firing Deck: quem vai lá dentro dispara com o transporte, uma arma por modelo.
const deckers = pk => onTable(pk).filter(t => (transportOf(t) || {}).deck).flatMap(riders);
const overwatchers = () => onTable(opp()).filter(u => !engaged(u) && canTarget(u) && weaponsForPhase(u, "shooting").length);
const ingressers = () => !learned("Rapid Ingress") ? [] : unitsOf(opp()).filter(u => alive(u) && inReserve(u) && !u.battleshocked);
const smokers = () => onTable(opp()).filter(u => targetHasUnitKeyword(u, "SMOKE") && canTarget(u));
const shadowSource = pk => onTable(pk).find(u => u.datasheetNames.some(n => datasheetLiveInUnit(u, n) && (findDatasheet(library, n).abilities || []).some(a => /Shadow in the Warp/.test(a))));
const mainAb = {
  acumen: pk => { const u = unitWith(pk, "Captain with Relic Shield"); return u && !M().daily["acumen" + T()] ? u : null; },
  surgery: pk => { const u = unitWith(pk, "Painboy"); return u && !M().healed[T()] ? u : null; },
  neuroloid: pk => { const u = unitWith(pk, "Neurotyrant"); return u && !M().daily["neuroloid" + T()] ? u : null; },
  neural: pk => { const u = unitWith(pk, "Neurolictor"); return u && !M().daily["neural" + T()] ? u : null; },
};

const STEPS = [
  { id: "cmd-start", phase: "command", title: "Início da Command phase",
    enter: () => {
      const g = state.game;
      ["playerA", "playerB"].forEach(pk => { state.setup[pk].cp += 1; });
      M().notes.push("+1 CP para os dois, já somado.");
      if (act() === firstPlayerKey()) ["playerA", "playerB"].forEach(pk => {
        const w = real(M().warlord[pk]);
        const name = alive(w) && w.datasheetNames.filter(n => datasheetLiveInUnit(w, n)).map(n => findDatasheet(library, n).warlordCp).find(Boolean);
        if (name) { state.setup[pk].cp += 1; M().notes.push("+1 CP para " + pname(pk) + ": " + name + " do Warlord, no início da ronda " + g.round + "."); }
      });
    },
    view: () => {
      const pk = act(), out = stack(), g = state.game, d = M().doctrine[pk];
      if (facOf(pk) === "Space Marines") {
        const now = armyDoctrine(pk);
        out.appendChild(panel(h("h2", "", "Combat Doctrines"), h("p", "", now ? now + " Doctrine ativa até à tua próxima Command phase." : "Escolhe uma para o exército, ou nenhuma. Cada uma só se usa 1 vez por batalha."),
          ...Object.keys(DOUTRINAS).map(n => h("div", "q", null, [stack(h("b", "", n), h("span", "sec", DOUTRINAS[n])), btn(now === n ? "Ativa" : d.used.includes(n) ? "Já usada" : "Usar", now === n ? "on" : "", () => { d.used.push(n); d.active = { name: n, from: T() }; }, !!now || d.used.includes(n))]))));
      }
      if (facOf(pk) === "Orks") {
        const used = g.warCry[pk] != null;
        out.appendChild(panel(h("h2", "", "Waaagh!"), h("p", "", used ? (unitsOf(pk).some(isRiledUp) ? "O exército está riled up até ao fim do próximo turno do adversário." : "O War Cry já foi usado nesta batalha.") : "War Cry, 1 vez por batalha: até ao fim do próximo turno, todos os Orks têm InvSv 5+, as armas de tiro têm [ASSAULT] e avançar não impede o charge."),
          row(btn(used ? "Já usado" : "War Cry", "gold-b", () => { g.warCry[pk] = T(); }, used))));
      }
      ["playerA", "playerB"].forEach(k => {
        if (!shadowSource(k) || M().shadow[k]) return;
        const extra = unitWith(k, "Neurotyrant") ? 1 : 0;
        out.appendChild(panel(h("h2", "", "Shadow in the Warp"), h("p", "", pname(k) + ", 1 vez por batalha: todas as unidades inimigas na mesa testam battle-shock" + (extra ? ", com −1 pelo Neurotyrant" : "") + ". Quem estiver a 6\" de um SYNAPSE testa com mais −1."),
          row(btn("Usar agora", "gold-b", () => { M().shadow[k] = true; onTable(OTHER[k]).forEach(u => ask({ kind: "shock", id: u.id, mod: extra, why: "Shadow in the Warp", modText: (extra ? "Já conta o −1 do Neurotyrant. " : "") + "Se está a 6\" de um SYNAPSE, tira mais 1 ao resultado." })); }))));
      });
      out.appendChild(cardsPanel(pk));
      return out;
    } },
  { id: "cmd-shock", phase: "command", title: "Battle-shock",
    skip: () => !onTable(act()).some(u => needsBattleshockTest(u) && !(M().tested[T()] || {})[u.id]),
    pending: () => shockList().map(u => uname(u) + " ainda não testou."),
    view: () => {
      const list = shockList(), pk = act(), end = u => { (M().tested[T()] = M().tested[T()] || {})[u.id] = true; };
      if (!list.length) return stack(h("p", "", "Todos os testes estão feitos."));
      return stack(...list.map(u => shockRow(u, { cure: true, why: u.battleshocked ? "Está battle-shocked: se passar, recupera." : "Está a metade da força ou menos.", onConfirm: () => end(u),
        bravery: u.battleshocked || !learned("Insane Bravery") ? null : row(btn("Insane Bravery (1 CP): passa sem rolar", "small", () => { useStrat(pk, "Insane Bravery", 1, u); M().bravery[pk] = true; end(u); }, !!M().bravery[pk] || !canStrat(pk, "Insane Bravery", 1))) })));
    } },
  { id: "cmd-abil", phase: "command", title: "Abilities da Command phase",
    skip: () => !Object.values(mainAb).some(f => f(act())),
    view: () => {
      const pk = act(), out = stack();
      const cap = mainAb.acumen(pk);
      if (cap) out.appendChild(panel(h("h2", "", "Strategic Acumen"), h("p", "", "O Captain escolhe uma doctrine só para " + fullName(cap) + ". Não gasta a do exército."),
        h("div", "row even", null, Object.keys(DOUTRINAS).map(n => btn(n, "", () => { M().daily["acumen" + T()] = true; addUnitEffect(cap, { key: "acumen", name: n + " Doctrine", doctrine: n, from: T(), until: T() + 2 }); })))));
      const pb = mainAb.surgery(pk);
      if (pb) { const once = M().daily["redbit" + pb.id]; out.appendChild(panel(h("h2", "", "Crude Surgery"), h("p", "", "O Painboy cura 3 wounds a " + fullName(pb) + ": primeiro os feridos, depois voltam modelos mortos com 1 wound."),
        row(btn("Cura 3", "gold-b", () => { heal(pb, 3); M().healed[T()] = true; }), once ? null : h("span", "sec", "1 vez por batalha, soma D3:"), ...(once ? [] : [1, 2, 3].map(n => btn("3 + " + n, "", () => { heal(pb, 3 + n); M().healed[T()] = true; M().daily["redbit" + pb.id] = true; })))))); }
      if (mainAb.neuroloid(pk)) out.appendChild(panel(h("h2", "", "Neuroloids"), h("p", "", "Até 2 unidades a 18\" do Neurotyrant contam como dentro de Synapse até à tua próxima Command phase."), row(btn("Escolher", "gold-b", () => pickAsk("neuroloid", "Que unidade a 18\" do Neurotyrant?", onTable(pk), { left: 2 })))));
      if (mainAb.neural(pk)) out.appendChild(panel(h("h2", "", "Neural Disruption"), h("p", "", "Escolhe um inimigo a 12\" do Neurolictor: testa battle-shock."), row(btn("Escolher", "gold-b", () => pickAsk("neural", "Que inimigo a 12\" do Neurolictor?", onTable(opp()))))));
      if (!out.children.length) out.appendChild(h("p", "", "Está tudo usado."));
      return out;
    } },
  { id: "cmd-end", phase: "command", title: "Missão", skip: () => state.game.round === 1 || state.game.round === 5, pending: primaryPending,
    view: () => {
      const pk = act(), swap = M().level > 1 && !M().swapped[pk] && M().cards[pk].length;
      return stack(primaryPanel(), swap ? panel(h("h2", "", "Trocar uma carta"), h("p", "", "1 vez por batalha, por 1 CP: deita fora uma secundária e tira outra do baralho."), row(...M().cards[pk].map(n => btn("Trocar " + n, "small", () => { state.setup[pk].cp -= 1; M().swapped[pk] = true; M().daily["swap" + T()] = true; dropCard(pk, n); }, state.setup[pk].cp < 1)))) : null, M().daily["swap" + T()] ? cardsPanel(pk) : null, fixVp());
    } },
  { id: "move", phase: "movement", title: "Mover as unidades",
    pending: () => { const n = onTable(act()).filter(u => !moveOf(u)).length; return n ? [(n === 1 ? "Falta marcar 1 unidade" : "Faltam marcar " + n + " unidades") + ": contam como paradas."] : []; },
    leave: () => onTable(act()).filter(u => !moveOf(u)).forEach(u => setMove(u, "still")),
    view: moveView },
  { id: "reserves", phase: "movement", title: "Entrar da reserva",
    skip: () => !unitsOf(act()).some(u => alive(u) && inReserve(u)) || (state.game.round < 2 && !unitsOf(act()).some(u => M().deep[u.id] && inReserve(u))),
    pending: () => state.game.round === 3 ? unitsOf(act()).filter(u => alive(u) && inReserve(u)).map(u => uname(u) + " é destruída no fim da ronda 3 se não entrar.") : [],
    view: () => {
      const list = unitsOf(act()).filter(u => alive(u) && inReserve(u));
      return stack(state.game.round === 3 ? h("div", "notice", "Última oportunidade: no fim desta ronda, as que ficarem na reserva são destruídas.") : null,
        h("p", "", list.length ? "Toca nas unidades que entram agora." : "Não há mais nada na reserva."),
        tiles(list.map(u => tile(u, { meta: deepStrike(u) ? "Deep Strike" : "pela borda", pick: () => { delete M().reserves[u.id]; delete M().deep[u.id]; setMove(u, "ingress"); } }))),
        ...onTable(act()).filter(t => moveOf(t) && moveOf(t).k === "ingress").flatMap(riders).map(u => exitPanel(u)));
    } },
  { id: "move-end", phase: "movement", title: "Objetivos", skip: () => !remindersFor("move-end").length, view: () => stack(...remindersFor("move-end").map(t => panel(h("p", "", t)))), noRemind: true },
  { id: "move-react", phase: "movement", side: "o", title: "O adversário responde ao movimento",
    skip: () => !(state.setup[opp()].cp >= 1 && (overwatchers().length || (state.game.round > 1 && ingressers().length))) && !unitWith(opp(), "Termagants") && !pilers().length,
    view: () => {
      if (M().snap) return attackView("shooting");
      const pk = opp(), out = stack();
      if (overwatchers().length && !stratUsed(pk, "Fire Overwatch") && state.setup[pk].cp >= 1) out.appendChild(stratOffer(pk, "Fire Overwatch", null, overwatchers(), "Quem dispara em Overwatch?", "overwatch"));
      if (state.game.round > 1 && ingressers().length && !stratUsed(pk, "Rapid Ingress") && state.setup[pk].cp >= 1) out.appendChild(stratOffer(pk, "Rapid Ingress", null, ingressers(), "Quem entra agora?", "ingress"));
      const tg = unitWith(pk, "Termagants");
      if (tg && !engaged(tg)) out.appendChild(panel(h("h2", "", "Skulking Horrors"), h("p", "", "Se um inimigo acabou um movimento a 8\" dos Termagants, eles podem mover até D6\".")));
      pilers().forEach(u => out.appendChild(panel(h("h2", "", "Pilin' Out"), h("p", "", "Se um inimigo acabou um movimento a 8\" do " + uname(inside(u)) + ", " + uname(u) + " pode sair, toda a 3\" dele."), row(btn("Sai agora", "gold-b", () => getOut(u, false))))));
      if (!out.children.length) out.appendChild(h("p", "", "Não há mais respostas."));
      return out;
    } },
  { id: "shoot-start", phase: "shooting", side: "o", title: "Antes dos tiros",
    skip: () => !smokers().length || !canStrat(opp(), "Smokescreen", 1),
    view: () => smokers().length && canStrat(opp(), "Smokescreen", 1) ? stratOffer(opp(), "Smokescreen", null, smokers(), "Quem se cobre com fumo?", "smoke") : stack(h("p", "", "Feito.")) },
  { id: "shoot", phase: "shooting", title: "Disparar",
    pending: () => { const n = onTable(act()).concat(deckers(act())).filter(u => !acted(u) && !noShoot(u)); return n.length ? ["Ainda não dispararam: " + n.map(uname).join(", ") + "."] : []; },
    view: () => {
      if (state.cycle.attackerId) return attackView("shooting");
      const deck = deckers(act()), list = onTable(act()).concat(deck), ok = u => !acted(u) && !noShoot(u);
      return stack(h("p", "", list.some(ok) ? "Que unidade dispara?" : "Já não há quem possa disparar."),
        deck.length ? h("p", "sec", "Firing Deck: quem vai dentro do transporte dispara na vez dele, uma arma por modelo. Mede a partir do transporte. As abilities dessas unidades não contam.") : null,
        tiles(list.slice().sort((a, b) => ok(b) - ok(a)).map(u => tile(u, { done: !ok(u), tags: acted(u) ? [["Já disparou", ""]] : noShoot(u) ? [[noShoot(u), ""]] : [], pick: () => {
          if (acted(u)) { const a = actedSetForCurrentPhase(); a.splice(a.indexOf(String(u.id)), 1); }
          state.cycle = emptyCycle(); state.cycle.attackerId = String(u.id); } }))));
    } },
  { id: "charge", phase: "charge", title: "Declarar charges", view: chargeView },
  { id: "charge-react", phase: "charge", side: "o", title: "Heroic Intervention",
    skip: () => !onTable(opp()).some(canHero),
    view: () => {
      if (M().sel && M().sel.kind === "charge") return chargePanel(real(M().sel.id));
      const pk = opp(), list = onTable(pk).filter(canHero), any = onTable(act()).some(charged);
      const go = (u, mode) => { const cost = heroicCost(u) + (mode === "fray" ? 1 : 0); useStrat(pk, "Heroic Intervention", cost, u); if (hasDs(u, "Von Ryan's Leapers")) M().strat[stratKey(pk)] = M().strat[stratKey(pk)].filter(x => x !== "Heroic Intervention"); M().sel = { kind: "charge", id: String(u.id), roll: null, targets: [], hero: mode }; };
      if (!list.length) return stack(h("p", "", "Não há mais unidades que possam intervir."));
      return stack(h("p", "", "Uma unidade a 12\" de um inimigo pode fazer charge agora."), ...list.map(u => panel(uhead(u, h("div", "row", null, [
        btn("A quem fez charge (" + heroicCost(u) + " CP)", "small", () => go(u, "leap"), !any || state.setup[pk].cp < heroicCost(u)),
        btn("A qualquer um a 6\" (" + (heroicCost(u) + 1) + " CP)", "small", () => go(u, "fray"), state.setup[pk].cp < heroicCost(u) + 1)])))));
    } },
  { id: "pile", phase: "fight", title: "Pile-in", skip: () => !M().pairs.length && !allOnTable().some(charged),
    view: () => stack(h("p", "", "Primeiro " + pname(act()) + ", depois " + pname(opp()) + ". Até 3\" por unidade engaged ou que fez charge."), pairsEditor()) },
  { id: "fight", phase: "fight", title: "Lutar", skip: () => !M().pairs.length && !allOnTable().some(charged),
    enter: () => { M().fight = { turn: act(), start: allOnTable().filter(engaged).map(u => String(u.id)), hitBy: {}, forced: null, last: null, pass: 0, over: false, back: null }; },
    pending: () => { const nx = nextFight(); return nx ? ["Ainda não lutaram: " + nx.pool.concat(nx.waiting).map(uname).join(", ") + "."] : []; },
    view: fightView },
  { id: "consol", phase: "fight", title: "Consolidar", skip: () => !M().fight || M().fight.key !== T(),
    pending: () => lateFighters().map(u => uname(u) + " ficou engaged e ainda não lutou."),
    view: () => {
      const late = lateFighters();
      return stack(...late.map(u => h("div", "counter", null, [h("h1", "", uname(u) + " luta já"), h("p", "", "Está engaged e ainda não foi escolhida nesta fase. " + pname(ownerOf(u)) + " ataca de volta."),
        row(btn("Lutar agora", "primary", () => { M().fight.forced = String(u.id); M().fight.over = false; M().fight.back = "consol"; state.cycle = emptyCycle(); state.cycle.attackerId = String(u.id); M().step = "fight"; }))])),
      h("p", "", "Primeiro " + pname(act()) + ", depois " + pname(opp()) + "."), pairsEditor());
    } },
  { id: "turn-end", phase: "fight", side: "x", title: "Fim do turno",
    pending: () => primaryPending().concat(lostReserves().map(u => uname(u) + " ficou na reserva até ao fim da ronda 3: é destruída.")),
    leave: () => lostReserves().flatMap(u => [u].concat(riders(u))).forEach(u => { delete M().inside[u.id]; u.groups.forEach(g => { g.liveCount = 0; }); delete M().reserves[u.id]; }),
    view: () => stack(primaryPanel(), cardsScoring(act()), cardsScoring(opp()), fixVp()) },
];
const shockList = () => onTable(act()).filter(u => needsBattleshockTest(u) && !(M().tested[T()] || {})[u.id]);
const lateFighters = () => M().fight ? allOnTable().filter(u => engaged(u) && !acted(u)) : [];
const lostReserves = () => state.game.round === 3 && act() === secondPlayerKey() ? unitsOf("playerA").concat(unitsOf("playerB")).filter(u => alive(u) && inReserve(u)) : [];
const deepStrike = u => !!M().deep[u.id] || u.groups.filter(g => g.liveCount > 0).every(g => (findDatasheet(library, g.datasheetName).abilities || []).some(a => /Deep Strike/.test(a)));
const stepNow = () => STEPS.find(s => s.id === M().step) || STEPS[0];
function nextStep() {
  for (let i = STEPS.indexOf(stepNow()) + 1; i < STEPS.length; i++) if (!STEPS[i].skip || !STEPS[i].skip()) return STEPS[i];
  return null;
}
function goTo(step) {
  M().step = step.id; M().sel = null; M().queue = []; M().snap = null; M().hold = null;
  state.game.phase = step.phase; state.cycle = emptyCycle();
  const k = T() + step.id;
  if (step.enter && !M().entered[k]) { M().entered[k] = true; step.enter(); if (step.id === "fight") M().fight.key = T(); }
}
function goNext(force) {
  const s = stepNow(), left = s.pending ? s.pending() : [];
  if (left.length && !force) { ui.confirm = left; return; }
  if (s.leave) s.leave();
  M().notes = [];
  const n = nextStep();
  if (n) return goTo(n);
  state.game.phase = "fight";
  advancePhase();
  M().fight = null;
  if (!state.game.ended) goTo(STEPS[0]);
}
function remindersFor(id) {
  const out = (LEMBRETES[id] || []).slice();
  LEMBRETES_UNIDADE.filter(r => r.step === id).forEach(r => {
    const pks = r.side === "a" ? [act()] : r.side === "o" ? [opp()] : ["playerA", "playerB"];
    pks.forEach(pk => { const u = unitWith(pk, r.ds); if (u) out.push(short(r.ds) + ": " + r.text); });
  });
  return out;
}

// ---------------------------------------------------------------------------
// Janelas por cima: stratagems, unidade, pontos, menu, adicionar unidade
// ---------------------------------------------------------------------------
function overlay(kids) {
  const o = h("div", "over", null, [h("div", "box", null, kids)]);
  o.onclick = e => { if (e.target === o) { ui.over = null; render(); } };
  return o;
}
const closeBtn = () => btn("Fechar", "", () => { ui.over = null; });
function stratRelevant(s, pk) {
  if (!s.steps) return true;
  return s.steps.includes(M().step) && (s.who === "x" || (s.who === "a") === (pk === act()));
}
// Tira todas as unidades dos dois jogadores e recomeça; ficam os nomes e o nível. Dá para desfazer.
function clearAll() {
  const level = M().level;
  ["playerA", "playerB"].forEach(pk => { state.setup[pk].units = []; });
  startNewGame();
  state.game.mesa = Object.assign(freshMesa(), { level });
  state.cycle = emptyCycle(); ui.over = null; ui.confirm = null;
}
// Exércitos prontos
const armyNames = a => [].concat(...a.units.map(([n, k, l, sp]) => [[n, k]].concat(l ? [[l, 1]] : [], sp ? [[sp, 1]] : [])));
// Miniaturas que o outro jogador já está a usar e que faltam para este exército.
function armyMissing(a, pk) {
  const need = {}; armyNames(a).forEach(([n, k]) => { need[n] = (need[n] || 0) + k; });
  const used = n => unitsOf(OTHER[pk]).reduce((t, u) => t + u.groups.filter(g => g.datasheetName === n).reduce((x, g) => x + g.initialCount, 0), 0);
  return Object.keys(need).filter(n => used(n) + need[n] > BOX_LIMITS[n]);
}
function loadArmy(a, pk) {
  unitsOf(pk).forEach(u => { delete M().reserves[u.id]; delete M().inside[u.id]; });
  state.setup[pk].units = [];
  const ds = n => n ? findDatasheet(library, n) : null;
  a.units.forEach(([n, count, leader, support]) => addUnitToPlayer(pk, ds(n), { leaderDs: ds(leader), supportDs: ds(support), count: squadSizing(ds(n)).adjustable ? count : null }));
  // Os transportes começam com gente (um Dedicated Transport vazio é destruído): primeiro as unidades maiores.
  unitsOf(pk).filter(transportOf).forEach(t => unitsOf(pk).slice().sort((a, b) => totalLive(b) - totalLive(a)).forEach(u => { if (ridesFor(u).includes(t)) board(u, t); }));
  M().warlord[pk] = String(unitsOf(pk)[0].id);
  ui.over = null;
}
const armyPoints = a => { const k = {}; return armyNames(a).reduce((t, [n, c]) => { k[n] = (k[n] || 0) + 1; return t + dsPointsFor(findDatasheet(library, n), c, k[n]).points; }, 0); };
const words = () => h("details", "", null, [h("summary", "", "O que querem dizer as palavras e as letras"), ...PALAVRAS.map(([k, v]) => h("p", "", null, [h("b", "gold", k + ": "), document.createTextNode(v)]))]);
const lines = list => h("ul", "help", null, list.map(t => h("li", "", t)));
function helpBtn() { const b = btn("?", "small helpb", () => { ui.over = { kind: "help" }; }); b.setAttribute("aria-label", "Ajuda deste passo"); return b; }
const OVERLAYS = {
  help: () => [row(h("h1", "", stepNow().title), closeBtn()), lines(AJUDA[stepNow().id]), words(), row(btn("Como funciona a app", "quiet", () => { ui.over = { kind: "how" }; }))],
  how: () => [row(h("h1", "", "Como funciona"), closeBtn()), ...(M().started ? [] : [h("h2", "", "Para preparar o jogo"), lines(AJUDA_PREPARAR), h("h2", "", "Durante o jogo")]),
    ...COMO_FUNCIONA.map(([k, v]) => stack(h("h3", "", k), h("p", "", v))), words()],
  ready: () => {
    const pk = ui.over.pk;
    return [row(h("h1", "", "Exército pronto para " + pname(pk)), closeBtn()),
      h("p", "sec", (unitsOf(pk).length ? "Troca o que lá está agora. " : "") + "Joguem os dois com o mesmo tamanho. Depois ainda podes juntar ou tirar unidades."),
      ...["Pequeno", "Médio", "Grande"].map(size => stack(h("h2", "", size), ...EXERCITOS.filter(a => a.size === size).map(a => {
        const miss = armyMissing(a, pk);
        return panel(row(h("h3", "", a.faction + (a.kind ? ", " + a.kind : "")), h("span", "gold", armyPoints(a) + " pontos"), btn("Escolher", "gold-b", () => loadArmy(a, pk), miss.length)),
          h("p", "", a.text), h("p", "sec", a.units.map(([n, c, l, sp]) => (c > 1 ? c + " " : "") + short(n) + (l || sp ? " com " + [l, sp].filter(Boolean).map(short).join(" e ") : "")).join(", ") + "."),
          miss.length ? h("p", "sec", pname(OTHER[pk]) + " já está a usar estas miniaturas.") : null);
      })))];
  },
  strat: () => {
    const now = s => ["playerA", "playerB"].some(pk => stratRelevant(s, pk));
    const list = ESTRATAGEMAS.filter(s => learned(s.name)).sort((a, b) => now(b) - now(a));
    const box = h("div", "", null, list.map(s => h("div", "strat" + (now(s) ? "" : " far"), null, [
      stack(row(h("h3", "", s.name), (NIVEL_STRAT[s.name] || 3) === M().level && M().level < 4 ? h("span", "tag good", "Novo") : null, h("span", "gold", s.cost + " CP")), h("span", "sec", s.when), h("span", "", s.effect)),
      h("div", "row", null, ["playerA", "playerB"].filter(pk => stratRelevant(s, pk)).map(pk => btn(stratUsed(pk, s.name) ? "Usado" : pname(pk) + " usa", "small", () => { useStrat(pk, s.name, s.cost); ui.over = null; }, !canStrat(pk, s.name, s.cost))))])));
    return [row(h("h1", "", "Stratagems"), closeBtn()), h("p", "sec", "Cada um: 1 vez por fase e por jogador. Uma unidade battle-shocked não pode ser alvo. " + (M().level < 4 ? "Nível " + M().level + ": só os que já estão a aprender." : "Os do detachment estão nas vossas folhas:")),
      M().level < 4 ? null : row(...["playerA", "playerB"].map(pk => btn("Detachment, " + pname(pk) + ": −1 CP", "small", () => { state.setup[pk].cp -= 1; M().notes.push("Stratagem do detachment: " + pname(pk) + " gastou 1 CP."); }, state.setup[pk].cp < 1))), box];
  },
  gear: () => {
    const u = real(ui.over.id); if (!u) return [closeBtn()];
    const back = ui.over.back, extra = gearPoints(u);
    return [uhead(u, btn("Pronto", "gold-b", () => { ui.over = back ? { kind: back, id: u.id } : null; })), h("h1", "", "Armas montadas"),
      h("p", "", "Marca o que a miniatura tem. No jogo aparecem só essas, e o tablet lembra-se para a próxima." + (extra ? " Somam " + extra + " pontos." : "")),
      ...[].concat(...gearSheets(u).map(n => EQUIPAMENTO[n].map((s, i) => {
        const v = gearSlot(u, n, i), pts = o => o[2] ? " (+" + o[2] + " pontos)" : "", top = gearModels(u, n) - (gearHas(u, n, s.also) ? 1 : 0);
        return panel(h("h3", "", (gearSheets(u).length > 1 ? short(n) + ": " : "") + s.t), h("p", "sec", s.one ? "Escolhe uma." : s.any ? (s.base ? "Marca as que houver." : "De base não tem. Toca se a miniatura tiver.") : "Cada uma custa mais " + s.pts + " pontos."),
          s.one ? row(...s.one.map((o, k) => btn(o[0] + (k ? "" : " (de base)") + pts(o), k === v ? "on" : "", () => setGear(u, n, i, k))))
            : s.any ? row(...s.any.map(o => btn((v.includes(o[0]) ? "✓ " : "") + o[0], v.includes(o[0]) ? "on" : "", () => { const nv = v.includes(o[0]) ? v.filter(x => x !== o[0]) : v.concat(o[0]); setGear(u, n, i, s.base && !nv.length ? s.base : nv); })))
              : row(...Array.from({ length: top + 1 }, (_, k) => btn(String(k), k === v ? "on" : "", () => setGear(u, n, i, k)))));
      })))];
  },
  unit: () => {
    const u = real(ui.over.id); if (!u) return [closeBtn()];
    const names = u.datasheetNames, fix = (g, k, d, lo, hi) => { g[k] = Math.max(lo, Math.min(hi, g[k] + d)); };
    const wt = h("table"); wt.appendChild(h("tr", "", null, ["Arma", "Alcance", "A", "Acerta", "S", "AP", "D"].map(x => h("th", "", x))));
    ["shooting", "fight"].forEach(ph => weaponsForPhase(findInstance(u.id), ph).forEach(w => wt.appendChild(h("tr", "", null, [w.name + ((w.keywords || []).length ? " [" + w.keywords.join(", ") + "]" : ""), w.range, w.A, toHitValue(w, ph) || "auto", w.S, w.AP, w.D].map(x => h("td", "", String(x)))))));
    return [uhead(u, closeBtn()),
      ...u.groups.map(g => panel(row(h("h3", "", short(g.label)), h("span", "sec", ["M", "T", "SV", "InvSV", "W", "LD", "OC"].filter(k => g.stats[k] != null).map(k => k + " " + g.stats[k]).join("  "))),
        h("div", "adj", null, [h("span", "", "Modelos vivos"), h("div", "ctl", null, [btn("−", "", () => fix(g, "liveCount", -1, 0, g.initialCount)), h("b", "", g.liveCount + "/" + g.initialCount), btn("+", "", () => { if (g.liveCount === 0) g.woundsRemainingOnCurrent = g.stats.W; fix(g, "liveCount", 1, 0, g.initialCount); })])]),
        g.stats.W > 1 ? h("div", "adj", null, [h("span", "", "Wounds do modelo ferido"), h("div", "ctl", null, [btn("−", "", () => fix(g, "woundsRemainingOnCurrent", -1, 1, g.stats.W)), h("b", "", g.woundsRemainingOnCurrent + "/" + g.stats.W), btn("+", "", () => fix(g, "woundsRemainingOnCurrent", 1, 1, g.stats.W))])]) : null)),
      row(gearBtn(u, "unit"), btn(u.battleshocked ? "Tirar battle-shocked" : "Marcar battle-shocked", "small", () => { u.battleshocked = !u.battleshocked; }), inside(u) ? btn("Já saiu do " + uname(inside(u)), "small", () => { delete M().inside[u.id]; }) : null, ...ridesFor(u).map(t => btn("Está dentro do " + uname(t), "small", () => board(u, t))),
        inside(u) ? null : btn(inReserve(u) ? "Está na mesa" : "Está na reserva", "small", () => { if (inReserve(u)) delete M().reserves[u.id]; else M().reserves[u.id] = true; }),
        moveOf(u) ? btn("Apagar o movimento", "small", () => { delete M().moves[T()][u.id]; }) : null, chargeOf(u) ? btn("Apagar o charge", "small", () => { delete M().charges[T()][u.id]; }) : null),
      h("h3", "", "Abilities"), h("ul", "", null, [].concat(...names.map(n => (findDatasheet(library, n).abilities || []).map(a => h("li", "", (names.length > 1 ? short(n) + ". " : "") + a))))), h("div", "scrollx", null, [wt]), weaponWords(["shooting", "fight"].flatMap(ph => weaponsForPhase(findInstance(u.id), ph)))];
  },
  score: () => [row(h("h1", "", "Pontos e CP"), closeBtn()), ...["playerA", "playerB"].map(pk => h("div", "adj", null, [h("span", "", "CP de " + pname(pk)), h("div", "ctl", null, [btn("−", "", () => { state.setup[pk].cp = Math.max(0, state.setup[pk].cp - 1); }), h("b", "", String(state.setup[pk].cp)), btn("+", "", () => { state.setup[pk].cp += 1; })])])),
    vpPad("playerA", "Correção"), vpPad("playerB", "Correção"),
    h("div", "", null, ["playerA", "playerB"].map(pk => h("p", "sec", pname(pk) + ": " + ([1, 2, 3, 4, 5].map(r => { const v = state.game.score[pk].filter(e => e.round === r).reduce((s, e) => s + e.vp, 0); return "ronda " + r + ", " + v; }).join("; ")) + ".")))],
  mission: () => [row(h("h1", "", "Missões"), closeBtn()), panel(h("h2", "", "Take and Hold"), h("ul", "", null, PRIMARIA.map(t => h("li", "", t)))), cardsPanel(act()), cardsPanel(opp()),
    h("p", "sec", "Um objetivo é de quem lá tiver mais OC somado. Máximo: 15 VP por ronda e 45 por jogo na missão, e o mesmo nas secundárias.")],
  army: () => [row(h("h1", "", pname(ui.over.pk)), closeBtn()), tiles(unitsOf(ui.over.pk).map(u => tile(u, { done: !alive(u), pick: () => { ui.over = { kind: "unit", id: u.id }; } })))],
  menu: () => [row(h("h1", "", "Menu"), closeBtn()),
    row(btn("Como funciona a app", "gold-b", () => { ui.over = { kind: "how" }; })),
    M().started ? row(btn(ui.over.sure ? "Toca outra vez para apagar este jogo" : "Novo jogo", ui.over.sure ? "primary" : "", () => { if (!ui.over.sure) { ui.over.sure = true; return; } const old = M(); startNewGame(); state.game.mesa = Object.assign(freshMesa(), { warlord: old.warlord, level: old.level }); ui.over = null; })) : null,
    row(btn(ui.over.sureAll ? "Toca outra vez: tira todas as unidades dos dois" : "Limpar tudo", ui.over.sureAll ? "primary" : "", () => { if (ui.over.sureAll) clearAll(); else ui.over.sureAll = true; })),
    M().started && !state.game.ended ? row(btn("Terminar o jogo agora", "", () => { state.game.ended = true; ui.over = null; })) : null,
    M().started ? levelPicker() : null,
    row(btn("Abrir a app antiga", "quiet", () => { window.location.href = "index.html"; })),
    h("p", "sec", "Fichas de " + RULES_VERSION_DATE + ", pontos " + POINTS_VERSION + ". Versão " + (typeof APP_VERSION !== "undefined" ? APP_VERSION : "?") + ".")],
  add: () => {
    const o = ui.over, pk = o.pk, units = unitsOf(pk), locked = units.length ? units[0].faction : null, fac = locked || o.fac || FACTIONS[0].label;
    const head = row(h("h1", "", "Adicionar a " + pname(pk)), closeBtn());
    if (o.ds) {
      const ds = findDatasheet(library, o.ds), z = squadSizing(ds), left = remainingCount(ds), fit = squadSizes(ds).filter(n => n <= left);
      const choice = (label, key, list) => list.length ? stack(h("h3", "", label), h("div", "row", null, [btn("Nenhum", !o[key] ? "on" : "", () => { o[key] = null; })].concat(list.map(x => btn(short(x.name), o[key] === x.name ? "on" : "", () => { o[key] = x.name; }))))) : null;
      if (o.count == null) o.count = fit.includes(z.defaultTotal) ? z.defaultTotal : fit[0] || Math.min(z.defaultTotal, left);
      return [head, h("div", "uhead", null, [photo(ds.name), h("h2", "", ds.name)]), choice("Leader", "leader", leadersFor(ds).filter(x => remainingCount(x) > 0)), choice("Support", "support", supportersFor(ds).filter(x => remainingCount(x) > 0)),
        z.adjustable && fit.length ? stack(h("h3", "", "Tamanho do esquadrão (tens " + left + " livres)"), h("div", "row", null, fit.map(n => btn(String(n), o.count === n ? "on" : "", () => { o.count = n; })))) : null,
        row(btn("Voltar", "quiet", () => { ui.over = { kind: "add", pk, fac }; }), btn("Adicionar", "primary", () => { addUnitToPlayer(pk, ds, { leaderDs: o.leader ? findDatasheet(library, o.leader) : null, supportDs: o.support ? findDatasheet(library, o.support) : null, count: z.adjustable ? o.count : null }); ui.over = { kind: "add", pk, fac }; }))];
    }
    const sizes = d => { const s = squadSizes(d); return s.length > 1 ? "Esquadrão: " + s.slice(0, -1).join(", ") + " ou " + s[s.length - 1] : ""; };
    const list = allDatasheets(library).filter(d => d.faction === fac && !((d.support_for || []).length && !(d.leader_for || []).length));
    return [head, locked ? null : h("div", "row", null, FACTIONS.map(f => btn(f.label, fac === f.label ? "on" : "", () => { o.fac = f.label; }))),
      tiles(list.map(d => { const left = remainingCount(d), z = squadSizing(d), no = left < (squadSizes(d)[0] || z.defaultTotal); const b = h("button", "tile", null, [photo(d.name), h("div", "n", short(d.name)), h("div", "m", no ? "já estão todos" : d.points + " pts" + (isFinite(left) ? ", " + left + " livres" : "")), sizes(d) ? h("div", "m", sizes(d)) : null]); b.disabled = no; b.onclick = () => { ui.over = { kind: "add", pk, fac, ds: d.name }; render(); }; return b; }))];
  },
};

// ---------------------------------------------------------------------------
// Preparar o jogo e fim do jogo
// ---------------------------------------------------------------------------
const givesCp = u => u.datasheetNames.some(n => (findDatasheet(library, n) || {}).warlordCp);
const cpText = u => givesCp(u) ? " (+1 CP por ronda)" : "";
// Quantas miniaturas pôr na mesa: "12 miniaturas: 11 Neurogaunts e 1 Neurotyrant".
function sizeText(u) {
  const n = u.groups.reduce((s, g) => s + g.initialCount, 0), big = u.groups.reduce((a, b) => b.initialCount > a.initialCount ? b : a);
  const own = g => g === big ? 2 : g.datasheetName === big.datasheetName ? 1 : 0; // esquadrão, o chefe dele e só depois os líderes
  const parts = u.groups.slice().sort((a, b) => own(b) - own(a)).map(g => g.initialCount + " " + short(g.label));
  return n + (n === 1 ? " miniatura" : " miniaturas") + (parts.length > 1 ? ": " + parts.slice(0, -1).join(", ") + " e " + parts[parts.length - 1] : "");
}
function setupView() {
  const col = pk => {
    const p = state.setup[pk], inp = h("input"); inp.value = p.name || ""; inp.placeholder = pk === "playerA" ? "Nome do jogador 1" : "Nome do jogador 2"; inp.setAttribute("aria-label", inp.placeholder); inp.oninput = () => { p.name = inp.value.trim(); }; inp.onchange = render;
    return h("div", "stack", null, [inp, row(h("h2", "", playerTotalPoints(p) + " pontos"), h("span", "sec", p.units.length ? facOf(pk) : "")),
      ...p.units.map(u => {
        const isChar = targetHasUnitKeyword(u, "CHARACTER"), wl = String(M().warlord[pk]) === String(u.id);
        return panel(uhead(u, h("span", "sec", unitPointsFor(p, u).points + " pts")), h("p", "gold", sizeText(u)), gearSheets(u).length ? h("p", "", "Armas: " + gearText(u) + ".") : null, inside(u) ? h("p", "", "Começa dentro do " + uname(inside(u)) + ".") : inReserve(u) ? h("p", "", "Começa na reserva.") : null, transportOf(u) ? h("p", "", riders(u).length ? "Leva " + seatsUsed(u) + " de " + transportOf(u).capacity + " lugares: " + riders(u).map(uname).join(", ") + "." : "Vazio, com " + transportOf(u).capacity + " lugares." + (targetHasUnitKeyword(u, "DEDICATED TRANSPORT") ? " Tem de começar com alguém lá dentro: vazio, é destruído." : "")) : null, row(gearBtn(u), isChar ? btn(wl ? "É o Warlord" + cpText(u) : "Escolher como Warlord" + cpText(u), "small" + (wl ? " on" : ""), () => { M().warlord[pk] = wl ? null : String(u.id); }) : null,
          inside(u) ? btn("Sair do " + uname(inside(u)) + " e começar na mesa", "small", () => { delete M().inside[u.id]; }) : null, ...ridesFor(u).map(t => btn("Pôr dentro do " + uname(t), "small", () => board(u, t))),
          inside(u) ? null : btn(inReserve(u) ? "Sair da reserva e começar na mesa" : "Pôr na reserva", "small", () => { if (inReserve(u)) delete M().reserves[u.id]; else M().reserves[u.id] = true; }),
          btn(ui.del === String(u.id) ? "Apagar mesmo? Toca outra vez" : "Apagar do exército", "small quiet", () => { if (ui.del !== String(u.id)) { ui.del = String(u.id); return; } ui.del = null; riders(u).concat([u]).forEach(x => { delete M().inside[x.id]; }); p.units = p.units.filter(x => x !== u); delete M().reserves[u.id]; if (wl) M().warlord[pk] = null; })));
      }), h("div", "row even", null, [btn("Exército pronto", p.units.length ? "" : "gold-b", () => { ui.over = { kind: "ready", pk }; }), btn("Adicionar unidade", "", () => { ui.over = { kind: "add", pk }; })])]);
  };
  const ready = ["playerA", "playerB"].every(pk => unitsOf(pk).length);
  return h("main", "stage", null, [h("div", "head", null, [h("h1", "", "Preparar o jogo"), btn("Como funciona", "small gold-b", () => { ui.over = { kind: "how" }; }), ["playerA", "playerB"].some(pk => unitsOf(pk).length) ? btn("Limpar tudo", "small quiet", () => { ui.over = { kind: "menu", sureAll: true }; }) : null]), levelPicker(), h("div", "setup", null, [col("playerA"), col("playerB")]),
    ready ? h("div", "remind", null, [h("b", "", "Antes de começar"), h("ul", "", null, ["Marquem os objetivos: um em casa de cada jogador e os outros no meio. Cada objetivo é uma zona de terreno inteira.", M().level > 3 ? "Escolham o detachment e os enhancements." : null, ...["playerA", "playerB"].filter(pk => !unitsOf(pk).some(u => String(u.id) === String(M().warlord[pk])) && unitsOf(pk).some(givesCp)).map(pk => "Falta escolher o Warlord de " + pname(pk) + ". Sem ele, perde 1 CP por ronda."), "Os líderes juntam-se às unidades agora, não durante o jogo."].concat(remindersFor("setup")).filter(Boolean).map(t => h("li", "", t)))]) : null]);
}
function startGame(first) {
  const old = M();
  startNewGame();
  state.game.mesa = Object.assign(freshMesa(), { started: true, reserves: old.reserves, inside: old.inside, warlord: old.warlord, level: old.level });
  state.game.firstPlayerKey = first; state.game.activePlayerKey = first;
  goTo(STEPS[0]);
}
function endView() {
  const a = scoreTotalFor("playerA"), b = scoreTotalFor("playerB");
  return h("main", "stage", null, [h("h1", "", a === b ? "Empate" : "Ganhou " + pname(a > b ? "playerA" : "playerB")), ...["playerA", "playerB"].map(pk => panel(row(h("h2", "", pname(pk)), h("span", "big", String(scoreTotalFor(pk)))), h("p", "sec", "Unidades vivas: " + unitsOf(pk).filter(alive).length + " de " + unitsOf(pk).length + ".")))]);
}

// ---------------------------------------------------------------------------
// Ecrã
// ---------------------------------------------------------------------------
function sideCol(pk, cls) {
  const p = state.setup[pk], turn = pk === act() && !state.game.ended;
  const who = h("button", "who", null, [h("h2", "", pname(pk)), h("span", "sec", turn ? "joga" : "")]);
  who.onclick = () => { ui.over = { kind: "army", pk }; render(); };
  const vp = h("button", "box", null, [h("span", "num", String(scoreTotalFor(pk))), h("span", "lab", "VP")]); vp.onclick = () => { ui.over = { kind: "score" }; render(); };
  const cpBox = h("button", "box", null, [h("span", "num gold", String(p.cp)), h("span", "lab", "CP")]); cpBox.onclick = vp.onclick;
  const s = h("aside", "side " + cls + (turn ? " turn" : ""), null, [who, h("div", "score", null, [vp, cpBox]),
    h("div", "cprow", null, [btn("−", "quiet", () => { p.cp = Math.max(0, p.cp - 1); }), h("span", "lab sec", "corrigir CP"), btn("+", "quiet", () => { p.cp += 1; })]),
    ...p.units.map(u => { const b = h("button", "urow" + (alive(u) ? "" : " dead"), null, [photo(u), h("span", "n", uname(u)), h("span", "live", alive(u) ? liveText(u).replace(" W", "") : "0")]); const tr = tagRow(u); if (alive(u) && tr.children.length) b.appendChild(tr); b.onclick = () => { ui.over = { kind: "unit", id: u.id }; render(); }; return b; })]);
  s.querySelector(".cprow .lab").style.textAlign = "center";
  s.style.setProperty("--fac", facColor(pk));
  return s;
}
function topBar() {
  const s = stepNow(), idx = s.id === "turn-end" ? 5 : PHASES.findIndex(p => p.key === s.phase);
  return h("header", "bar", null, [h("div", "round", null, [document.createTextNode("Ronda "), h("b", "", String(state.game.round)), document.createTextNode(" de 5")]),
    h("div", "track", null, PHASES.map(p => p.label).concat(["Fim"]).map((l, i) => h("span", i === idx ? "now" : i < idx ? "done" : "", l))), btn("Menu", "small", () => { ui.over = { kind: "menu" }; })]);
}
function dock() {
  const d = h("footer", "dock"), back = btn("Desfazer", "quiet", () => {}, !undoStack.length && !ui.confirm); back.onclick = undo; d.appendChild(back);
  if (!M().started) {
    d.appendChild(btn("Menu", "quiet", () => { ui.over = { kind: "menu" }; }));
    const ready = ["playerA", "playerB"].every(pk => unitsOf(pk).length);
    d.appendChild(h("span", "ask", ready ? "Tudo na mesa? Quem joga primeiro?" : "Escolhe um exército pronto ou adiciona unidades, para os dois jogadores."));
    if (ready) ["playerA", "playerB"].forEach(pk => d.appendChild(btn("Começa " + pname(pk), "primary", () => startGame(pk))));
    return d;
  }
  if (state.game.ended) { d.appendChild(btn("Menu", "quiet", () => { ui.over = { kind: "menu" }; })); return d; }
  if (ui.confirm) {
    d.appendChild(h("span", "ask", ui.confirm.join(" ")));
    d.appendChild(btn("Ficar aqui", "", () => { ui.confirm = null; }));
    d.appendChild(btn("Avançar na mesma", "primary next", () => { ui.confirm = null; goNext(true); }));
    return d;
  }
  d.appendChild(btn("Stratagems", "", () => { ui.over = { kind: "strat" }; }));
  d.appendChild(btn("Missões", "", () => { ui.over = { kind: "mission" }; }));
  const busy = M().queue.length || state.cycle.step > 0 || M().snap, n = nextStep();
  d.appendChild(btn("Seguinte: " + (n ? n.title : state.game.round === 5 && act() === secondPlayerKey() ? "fim do jogo" : "turno de " + pname(opp())), "primary next", () => goNext(false), busy));
  return d;
}
function stage() {
  const s = stepNow(), who = s.side === "x" ? null : s.side === "o" ? opp() : act();
  const fightPk = s.id === "fight" && nextFight() ? nextFight().pk : who;
  const t = fightPk ? h("span", "turnof", pname(fightPk)) : null; if (t) t.style.setProperty("--fac", facColor(fightPk));
  const inFlow = M().queue.length > 0 || state.cycle.step > 0;
  const main = h("main", "stage", null, [h("div", "head", null, [h("h1", "", s.title), h("div", "row headr", null, [t, helpBtn()])]), inFlow || state.cycle.attackerId || M().sel || !M().notes.length ? null : h("div", "notice", null, M().notes.map(n => h("div", "", n))), M().queue.length ? queueView() : s.view()]);
  const rem = s.noRemind || inFlow || state.cycle.attackerId || M().sel ? [] : remindersFor(s.id);
  if (rem.length) main.appendChild(h("div", "remind", null, [h("b", "", "Não te esqueças"), h("ul", "", null, rem.map(x => h("li", "", x)))]));
  return main;
}
let lastWhere = "";
render = function () {
  tidy();
  const cur = serialize();
  if (lastSer !== null && cur !== lastSer) { undoStack.push(lastSer); if (undoStack.length > 80) undoStack.shift(); }
  const root = document.getElementById("root"), play = M().started && !state.game.ended;
  const old = root.querySelector(".stage"), top = old ? old.scrollTop : 0, oldBox = root.querySelector(".over .box"), boxTop = oldBox ? oldBox.scrollTop : 0;
  const app = h("div", "app" + (play ? "" : " wide"), null, play ? [topBar(), sideCol("playerA", "a"), stage(), sideCol("playerB", "b")] : [M().started ? endView() : setupView()]);
  app.appendChild(dock());
  if (ui.over) app.appendChild(overlay(OVERLAYS[ui.over.kind]()));
  root.innerHTML = ""; root.appendChild(app);
  const where = M().started + M().step + T() + M().queue.length + (M().sel ? M().sel.kind + M().sel.id : "") + state.cycle.step + state.cycle.attackerId;
  if (where === lastWhere) { root.querySelector(".stage").scrollTop = top; const nb = root.querySelector(".over .box"); if (nb) nb.scrollTop = boxTop; }
  lastWhere = where;
  lastSer = serialize();
  saveStateToLocalStorage();
  try { localStorage.setItem(LOCAL_STORAGE_KEY + "_cycle", JSON.stringify(state.cycle)); } catch (e) { /* sem armazenamento: joga-se na mesma */ }
};

// ---------------------------------------------------------------------------
// Arranque
// ---------------------------------------------------------------------------
let swUpdateAvailable = false, swWaitingWorker = null; // o motor lê-as no ecrã da app antiga
(function boot() {
  loadStateFromLocalStorage();
  try {
    if (!localStorage.getItem(LOCAL_STORAGE_KEY)) {
      // Primeira vez: aproveita os nomes e os exércitos da app antiga, com tudo vivo.
      const old = JSON.parse(localStorage.getItem("w40k_tracker_armageddon_state_v1") || "null");
      if (old && old.setup) { Object.assign(state.setup, old.setup); uidCounter = Math.max(uidCounter, old.uidCounter || 1); refreshUnitStats(); startNewGame(); }
    } else {
      const c = JSON.parse(localStorage.getItem(LOCAL_STORAGE_KEY + "_cycle") || "null");
      if (c) state.cycle = Object.assign(emptyCycle(), c);
    }
  } catch (e) { /* dados antigos ilegíveis: começa vazio */ }
  if (state.game.mesa) state.game.mesa = Object.assign(freshMesa(), state.game.mesa);
  render();
})();

if (navigator.wakeLock) {
  const hold = () => { if (document.visibilityState === "visible") navigator.wakeLock.request("screen").catch(() => {}); };
  document.addEventListener("click", hold, { once: true });
  document.addEventListener("visibilitychange", hold);
}
if ("serviceWorker" in navigator) {
  window.addEventListener("load", () => navigator.serviceWorker.register("./service-worker.js").then(reg => {
    // A versão nova só entra quando não há jogo a decorrer; senão espera pela próxima abertura.
    const swap = w => { if (w && !M().started) w.postMessage("skipWaiting"); };
    swap(reg.waiting);
    reg.addEventListener("updatefound", () => { const w = reg.installing; if (w) w.addEventListener("statechange", () => { if (w.state === "installed") swap(w); }); });
  }).catch(() => {}));
}
