// Simulador de partidas entre exércitos prontos, para afinar o equilíbrio.
// Uso: node tools/simular.js [jogos por confronto] [tamanho]. Metade dos jogos usa outras armas (ALT_LOAD).
// Usa as fichas da app. É uma aproximação: unidades são discos, sem stratagems nem detachments, e os
// dois lados jogam com a mesma "cabeça" simples, com estilos (agressivo, objetivos, cauteloso) sorteados.
const { Worker, isMainThread, parentPort, workerData } = require("worker_threads");
const path = require("path"), os = require("os");

// Armas assumidas onde a ficha dá a escolher. alt = usa a melhor contra o alvo. n: "all" ou número.
const LOAD = {
  "Captain with Relic Shield": { r: ["Heavy bolt pistol"], m: ["Master-crafted power weapon"] },
  "Intercessor Squad": { r: [["Bolt rifle - focused", "Bolt rifle - saturation"], { n: 1, alt: ["Grenade launcher - frag", "Grenade launcher - krak"] }], m: [{ less: 1, alt: ["Knives and fists"] }, { n: 1, alt: ["Chainsword"] }] },
  "Vanguard Veteran Squad with Jump Packs": { r: [{ less: 1, alt: ["Heavy bolt pistol"] }, { n: 1, alt: ["Plasma pistol - standard"] }], m: ["Master-crafted power weapon"] },
  "Eradicator Squad with Heavy Bolters": { r: ["Heavy bolter"], m: ["Ceramite fists"] },
  "Ancient": { r: [["Bolt rifle - focused", "Bolt rifle - saturation"]], m: ["Ceramite fists"] },
  "Land Speeder": { r: ["Multi-melta", "Onslaught gatling cannon", "Stormfury missile launcher"], m: ["Armoured impact"] },
  "Land Raider Redeemer": { r: ["Flamestorm cannon - esquerdo", "Flamestorm cannon - direito", "Twin assault cannon"], m: ["Armoured tracks"] },
  "Redemptor Dreadnought": { r: ["Heavy onslaught gatling cannon", "Onslaught gatling cannon", "Storm bolters"], m: ["Redemptor fist"] },
  "Eliminator Squad": { r: ["Bolt sniper rifle"], m: ["Ceramite fists"] },
  "Warboss": { r: ["Kustom shoota"], m: [["Power klaw", "Kustom choppa"]] },
  "Boyz": { r: [{ less: 1, alt: ["Shoota"] }, { n: 1, alt: ["Rokkit Launcha - Busta", "Rokkit Launcha - Blasta"] }], m: ["Choppa"] },
  "Boss Nob": { r: [["Kombi-skorcha - Skorcha", "Kombi-skorcha - Shoota"]], m: ["Power klaw"] },
  "Mek Gunz": { r: ["Smasha Gun"], m: ["Scavenged Shivs"] },
  "Trukk": { r: ["Dual Big Shoota"], m: ["Spiked Ram"] },
  "Nazdreg": { r: [["Kustom Blasta X - Gatler", "Kustom Blasta X - Shoota", "Kustom Blasta X - Skorcha"]], m: ["Moonchewa", "Kustom Blasta X (combate)"] },
  "Librarian": { r: [["Smite - witchfire", "Smite - focused witchfire"]], m: ["Force weapon"] },
  "Termagants": { r: ["Fleshborer"], m: ["Chitinous claws and teeth"] },
  "Ripper Swarms": { r: [], m: ["Chitinous claws and teeth"] },
};
// Mesma lista com outras armas, para ver se o resultado depende do que as miniaturas têm.
const ALT_LOAD = { "Redemptor Dreadnought": { r: [["Macro plasma incinerator - standard", "Macro plasma incinerator - supercharge"], "Onslaught gatling cannon", "Fragstorm grenade launchers"], m: ["Redemptor fist"] }, "Eliminator Squad": { r: ["Las fusil"], m: ["Ceramite fists"] }, "Mek Gunz": { r: ["Kustom Mega-kannon"], m: ["Scavenged Shivs"] } };

const W = 44, H = 60, OBJ = [[22, 8], [8, 34], [22, 30], [36, 26], [22, 52]];
const RUINS = [[22, 8, 5, 3], [8, 34, 4, 3.5], [22, 30, 4, 3], [36, 26, 4, 3.5], [22, 52, 5, 3], [9, 17, 4, 2.5], [35, 43, 4, 2.5], [34, 13, 4, 2], [10, 47, 4, 2], [21, 19, 3, 2], [23, 41, 3, 2]];

function engine(seed, ds, alt) {
  let s = seed >>> 0; const rnd = () => { s = (s + 0x6D2B79F5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  const d6 = () => 1 + Math.floor(rnd() * 6), num = x => { const v = parseFloat(x); return isNaN(v) ? null : v; };
  const D = {}; ds.forEach(d => { D[d.name] = d; }); D["Boss Nob"] = Object.assign({}, D.Boyz, { name: "Boss Nob" });
  const avg = x => { if (typeof x === "number") return x; const m = /^(\d*)D(\d)(?:\+(\d+))?$/.exec(x); return m ? (+(m[1] || 1)) * (+m[2] + 1) / 2 + +(m[3] || 0) : +x; };
  const roll = x => { if (typeof x === "number") return x; const m = /^(\d*)D(\d)(?:\+(\d+))?$/.exec(x); if (!m) return +x; let t = +(m[3] || 0); for (let i = 0; i < +(m[1] || 1); i++) t += 1 + Math.floor(rnd() * +m[2]); return t; };
  const wcache = {};
  function weapon(dn, name, melee) {
    const k = dn + "|" + name; if (wcache[k]) return wcache[k];
    const w = (D[dn][melee ? "melee_weapons" : "ranged_weapons"] || []).find(x => x.name === name); if (!w) throw new Error("arma " + k);
    const kw = w.keywords || [], n = p => { const x = kw.find(z => z === p || z.startsWith(p + " ")); return x ? (+x.slice(p.length + 1) || 1) : 0; };
    return wcache[k] = { id: k, A: w.A, hit: num(w.BS || w.WS), S: w.S, AP: -w.AP, D: w.D, range: melee ? 0 : num(w.range), rf: n("RAPID FIRE"), blast: n("BLAST") || n("CLEAVE"), sus: n("SUSTAINED HITS"), melta: n("MELTA"), lethal: kw.includes("LETHAL HITS"), lethalX: !!w.lethalHitsExceptTargets, dev: kw.includes("DEVASTATING WOUNDS"), devX: !!w.devastatingWoundsExceptTargets, devInf: !!w.devastatingWoundsOnlyTargets, susX: !!w.sustainedHitsExceptTargets, twin: kw.includes("TWIN-LINKED"), heavy: kw.includes("HEAVY"), assault: kw.includes("ASSAULT"), cq: kw.includes("CLOSE-QUARTERS") || kw.includes("PISTOL"), torrent: kw.includes("TORRENT"), ic: kw.includes("IGNORES COVER"), haz: kw.includes("HAZARDOUS"), extra: kw.includes("EXTRA ATTACKS"), antiFly: kw.some(x => /ANTI-FLY 2/.test(x)), antiInf: kw.some(x => /ANTI-INFANTRY 4/.test(x)), cond: D[dn].conditionalBlast && D[dn].conditionalBlast.weapon === name ? 1 : 0, extraVs: D[dn].attacksBonusVsNonMV && D[dn].attacksBonusVsNonMV.weapon === name ? D[dn].attacksBonusVsNonMV.attacks : 0 };
  }
  const slots = (dn, melee) => { const L = (alt && ALT_LOAD[dn]) || LOAD[dn], src = L ? L[melee ? "m" : "r"] : (D[dn][melee ? "melee_weapons" : "ranged_weapons"] || []).map(w => w.name); return src.map(x => { const o = typeof x === "string" ? { alt: [x] } : Array.isArray(x) ? { alt: x } : x; return { n: o.n || 0, less: o.less || 0, alt: o.alt.map(a => weapon(dn, a, melee)) }; }); };
  let uid = 0;
  function make([name, count, leader, support], side) {
    const g = [], add = (dn, n) => { const d = D[dn]; const multi = d.multiProfile || []; const st = d.stats || (d.profiles && d.profiles[0] && d.profiles[0].stats); g.push({ dn, n, max: n, W: st.W, hp: st.W, T: st.T, sv: num(st.SV), inv: num(st.InvSV), M: num(st.M), LD: num(st.LD), OC: st.OC, r: slots(dn, false), m: slots(dn, true), kw: d.keywords || [] }); };
    if (name === "Boyz") { add("Boyz", count - 1); add("Boss Nob", 1); g.forEach((x, i) => Object.assign(x, { W: i ? 3 : 1, hp: i ? 3 : 1, T: 5, sv: 5, inv: null, M: 6, LD: 7, OC: 2 })); } else add(name, count);
    if (support) add(support, 1); if (leader) add(leader, 1);
    const kws = g[0].kw, all = [name, leader, support].filter(Boolean), has = n => all.includes(n), mv = kws.includes("MONSTER") || kws.includes("VEHICLE");
    const tot = g.reduce((a, x) => a + x.n, 0);
    const pts = (() => { const d = D[name], z = d.pointsBySize || ((d.pointsTiers || [])[0] || {}).bySize || {}; return (z[count] || d.points) + [leader, support].filter(Boolean).reduce((a, n) => a + D[n].points, 0); })();
    return { id: uid++, side, name, g, all, has, pts, mv, inf: kws.includes("INFANTRY"), fly: kws.includes("FLY"), M: Math.min(...g.map(x => x.M)), T: g[0].T, r: mv ? 2 + (pts > 200 ? 1 : 0) : Math.max(0.8, Math.sqrt(tot) * 0.75), char: !!leader, maxW: g.reduce((a, x) => a + x.W * x.max, 0), tot, stealth: !!D[name].stealth, ff: !!D[name].fightsFirst, infil: (D[name].abilities || []).some(a => /Infiltrators/.test(a)), ds: ["Nazdreg"].includes(name), dmgd: D[name].damaged, cap: D[name].transport, eng: new Set(), x: 0, y: 0, alive: true, shot: false, bs: false, sus1: has("Winged Tyranid Prime"), hit1: has("Neurotyrant") && name === "Neurogaunts", big: has("Bigboss"), lance: has("Chaplain with Jump Pack") };
  }
  const wleft = u => u.g.reduce((a, x) => a + (x.n ? (x.n - 1) * x.W + x.hp : 0), 0), nm = u => u.g.reduce((a, x) => a + x.n, 0);
  const lone = u => u.name === "Neurolictor";
  const cnt = (x, sl) => sl.n ? (x.n > 0 ? Math.min(sl.n, x.n) : 0) : Math.max(0, x.n - (sl.less || 0)) || (x.n && sl.less && x.n <= sl.less ? 0 : 0);
  // Probabilidades de um ataque: devolve {A, ph, pc, pw...} para o valor esperado e para os dados.
  function prof(u, w, t, c) {
    let A = typeof w.A === "number" ? w.A : null; const add = (c.half ? w.rf : 0) + (w.blast + w.cond) * Math.floor(nm(t) / 5) + (t.mv ? 0 : w.extraVs) + (c.chA && w.id.startsWith("Vanguard") ? 1 : 0) + (c.chA && w.id.startsWith("Warboss") ? 3 : 0);
    let need = w.hit, mod = 0;
    if (!w.range ? false : c.cover && !w.ic) need += 1;
    if (!w.range && u.big) mod++; if (u.hit1) mod++; if (w.range && w.heavy && c.still) mod++; if (w.range && u.name === "Intercessor Squad" && c.obj) mod++;
    if (u.dmgd && wleft(u) <= u.dmgd.maxWounds) mod--; if (c.bigmv) mod--;
    need = Math.min(6, Math.max(2, (need || 0) - Math.max(-1, Math.min(1, mod))));
    const S = w.S + (c.chA && w.id.startsWith("Warboss") ? 2 : 0), T = t.T; let wn = S >= 2 * T ? 2 : S > T ? 3 : S === T ? 4 : S * 2 <= T ? 6 : 5;
    if (u.lance && c.chA && !w.range) wn--; if (t.name === "Redemptor Dreadnought" && S > T) wn++; wn = Math.min(6, Math.max(2, wn));
    let crit = 6; if (w.antiFly && t.fly) { crit = 2; wn = 2; } if (w.antiInf && t.inf) { crit = 4; wn = Math.min(4, wn); }
    const g = t.g.find(x => x.n) || t.g[0], sv = Math.min(g.sv + w.AP - 0, g.inv || 9, t.riled ? 5 : 9, t.has("Librarian") ? 4 : 9);
    return { A, add, need, torrent: w.torrent, wn, crit, sv: Math.max(2, sv), sus: Math.max(w.susX && t.mv ? 0 : w.sus, u.sus1 ? 1 : 0, u.name === "Big Mek Dakkarig" && u.riled ? 1 : 0), lethal: (w.lethal && !(w.lethalX && t.mv)) || (!w.range && c.chA && u.name === "Boyz"), dev: (w.dev && !(w.devX && t.mv) && !(w.devInf && !t.inf)) || (u.name === "Land Raider Redeemer" && c.d12 && !t.mv), twin: w.twin, melta: c.half ? w.melta : 0, W: g.W };
  }
  function ev(u, w, n, t, c) {
    const p = prof(u, w, t, c), A = n * (avg(w.A) + p.add), P = x => x > 6 ? 0 : (7 - x) / 6;
    let h = p.torrent ? 1 : P(p.need), cr = p.torrent ? 0 : 1 / 6; const auto = p.lethal ? cr : 0; h = h - auto + p.sus * cr;
    let pw = P(p.wn), pc = P(p.crit); if (p.twin) { pc += (1 - pw) * pc; pw += (1 - pw) * pw; }
    const fail = p.sv > 6 ? 1 : (p.sv - 1) / 6, reg = (h * pw + auto - (p.dev ? h * pc : 0)) * fail + (p.dev ? h * pc : 0);
    return A * reg * Math.min(p.W, avg(w.D) + p.melta) * (t.name === "Psychophage" ? 2 / 3 : 1);
  }
  function hurt(t, dmg, mortal) {
    if (t.name === "Psychophage") { let k = 0; for (let i = 0; i < dmg; i++) if (d6() < 5) k++; dmg = k; }
    while (dmg > 0) { const g = t.g.find(x => x.n > 0); if (!g) return; const k = Math.min(dmg, g.hp); g.hp -= k; dmg -= k; if (g.hp <= 0) { g.n--; g.hp = g.W; if (!mortal) return; } else return; }
  }
  function attack(u, w, n, t, c) {
    for (let i = 0; i < n && nm(t); i++) {
      const p = prof(u, w, t, c); let a = roll(w.A) + p.add;
      while (a-- > 0 && nm(t)) {
        let hits = 0, auto = 0; if (p.torrent) hits = 1; else { const r = d6(); if (r === 6) { if (p.lethal) auto = 1; else hits = 1; hits += p.sus; } else if (r >= p.need) hits = 1; }
        for (let k = 0; k < hits + auto; k++) { let cr = false, ok = k >= hits; if (!ok) { let r = d6(); if (r < p.wn && p.twin) r = d6(); ok = r >= p.wn; cr = r >= p.crit; } if (!ok) continue; if (p.dev && cr) { hurt(t, roll(w.D) + p.melta); continue; } if (d6() < p.sv) hurt(t, roll(w.D) + p.melta); }
      }
      if (w.haz && d6() <= 2) hurt(u, u.mv ? 3 : 1, true);
    }
  }
  const best = (u, sl, n, t, c, f) => { let b = null, bv = -1; sl.alt.forEach(w => { if (f && !f(w)) return; const v = ev(u, w, n, t, c); if (v > bv) { bv = v; b = w; } }); return [b, bv]; };
  // ---------------------------------------------------------------- mesa
  const cd = (a, b) => Math.hypot(a.x - b.x, a.y - b.y), dist = (a, b) => Math.max(0, cd(a, b) - a.r - b.r);
  const inR = (p, r) => Math.abs(p.x - r[0]) <= r[2] && Math.abs(p.y - r[1]) <= r[3];
  function crosses(a, b, r) { let t0 = 0, t1 = 1; const dx = b.x - a.x, dy = b.y - a.y; for (const [p, q] of [[-dx, a.x - (r[0] - r[2])], [dx, r[0] + r[2] - a.x], [-dy, a.y - (r[1] - r[3])], [dy, r[1] + r[3] - a.y]]) { if (Math.abs(p) < 1e-9) { if (q < 0) return false; } else { const k = q / p; if (p < 0) { if (k > t1) return false; if (k > t0) t0 = k; } else { if (k < t0) return false; if (k < t1) t1 = k; } } } return t0 < t1; }
  function see(a, t) { let cover = t.stealth; for (const r of RUINS) { const it = inR(t, r), ia = inR(a, r); if (it) { cover = true; if (!ia && t.inf && !t.shot && cd(a, t) - a.r - t.r > (t.name === "Eliminator Squad" ? 12 : 15)) return 0; } else if (!ia && crosses(a, t, r)) return 0; } return cover ? 1 : 2; }
  const onObj = (p, o, r) => Math.hypot(p.x - o[0], p.y - o[1]) <= 4 + r * 0.6;
  let evc = new Map();
  function shootEV(u, pos, t, still, adv, inEng) {
    const d = Math.max(0, Math.hypot(pos.x - t.x, pos.y - t.y) - u.r - t.r); if (d > 48 || (lone(t) && d > 12)) return 0; const v = see(Object.assign({ stealth: false }, pos), t); if (!v) return 0;
    const db = d <= 6 ? 0 : d <= 9 ? 1 : d <= 12 ? 2 : d <= 18 ? 3 : d <= 24 ? 4 : d <= 36 ? 5 : 6, k = ((((((u.id * 64 + t.id) * 8 + db) * 2 + (v === 1 ? 1 : 0)) * 2 + (still ? 1 : 0)) * 2 + (adv ? 1 : 0)) * 2 + (inEng ? 1 : 0)); const hit = evc.get(k); if (hit !== undefined) return hit;
    let s = 0; const lim = [6, 9, 12, 18, 24, 36, 48][db], c0 = { cover: v === 1, still, d12: lim <= 12, bigmv: inEng && u.mv };
    u.g.forEach(g => g.r.forEach(sl => { const n = cnt(g, sl); if (!n) return; s += Math.max(0, ...sl.alt.filter(w => w.range >= lim && (!adv || w.assault || u.riled) && (!inEng || u.mv || w.cq)).map(w => ev(u, w, n, t, Object.assign({ half: lim <= w.range / 2 }, c0)))); }));
    const val = Math.min(s, wleft(t)) / t.maxW * t.pts; evc.set(k, val); return val;
  }
  function meleeEV(u, t, ch) { const k = -1 - ((u.id * 64 + t.id) * 2 + (ch ? 1 : 0)); const hit = evc.get(k); if (hit !== undefined) return hit; let s = 0; const c = { chA: ch }; u.g.forEach(g => g.m.forEach(sl => { const n = cnt(g, sl); if (n) s += Math.max(...sl.alt.map(w => ev(u, w, n, t, c))); })); const v = Math.min(s, wleft(t)) / t.maxW * t.pts; evc.set(k, v); return v; }
  const PCH = [1, 1, 1, 35 / 36, 33 / 36, 30 / 36, 26 / 36, 21 / 36, 15 / 36, 10 / 36, 6 / 36, 3 / 36, 1 / 36];
  const pch = d => PCH[Math.min(12, Math.max(0, Math.ceil(d - 1)))] * (d - 1 > 12 ? 0 : 1);

  function game(la, lb, firstSide) {
    uid = 0; const U = la.map(x => make(x, 0)).concat(lb.map(x => make(x, 1))), vp = [0, 0], prim = [0, 0], inside = new Map();
    const style = [0, 1].map(() => ({ dmg: 0.7 + rnd() * 0.8, ch: 0.6 + rnd() * 1.0, obj: 18 + rnd() * 30, th: 0.1 + rnd() * 0.5 }));
    const fac = [la, lb].map(l => l.some(x => x[0] === "Boyz") ? "O" : l.some(x => x[0] === "Intercessor Squad") ? "S" : "T"), once = [false, false];
    const live = sd => U.filter(u => u.alive && u.side === sd && u.on), foesOf = u => U.filter(t => t.alive && t.on && t.side !== u.side);
    // preparação: transportes
    [0, 1].forEach(sd => { const us = U.filter(u => u.side === sd), t = us.find(u => u.cap); if (!t) return; let free = t.cap.capacity; const okk = us.filter(u => u.inf && !u.g.some(g => g.kw.includes("JUMP PACK")) && ["Boyz", "Intercessor Squad"].includes(u.name)); okk.forEach(u => { if (u.tot <= free && !u.mv) { free -= u.tot; inside.set(u, t); } }); });
    [0, 1].forEach(sd => { const f = p => sd ? { x: W - p.x, y: H - p.y } : p, us = U.filter(u => u.side === sd); let i = 0;
      us.forEach(u => { u.on = !inside.has(u) && !u.ds; if (!u.on) return; const front = u.g.reduce((a, g) => a + g.r.length, 0) === 0 || u.M >= 10 || u.cap; let p;
        if (u.infil) p = { x: 6 + rnd() * 32, y: 19 + rnd() * 3 }; else if (["Gretchin", "Neurogaunts"].includes(u.name)) p = { x: 22, y: 8 }; else { const col = i++ % 6; p = { x: 5 + col * 6.8 + rnd() * 2, y: front ? 10 : 5 + rnd() * 5 }; } if (!u.infil && !["Gretchin", "Neurogaunts"].includes(u.name)) { let bv = 1e9; for (let k = 0; k < 14; k++) { const q = { x: 3 + rnd() * 38, y: 3 + rnd() * 8.5, r: u.r, inf: u.inf, shot: false }; let v = front ? (11.5 - q.y) * 0.5 : 0; [[6, 48], [14, 50], [22, 48], [30, 50], [38, 48]].forEach(([x, y]) => { if (see({ x, y, r: 1 }, q)) v++; }); us.forEach(o => { if (o !== u && o.dep && Math.hypot(o.dep.x - q.x, o.dep.y - q.y) < o.r + u.r) v += 4; }); if (v < bv) { bv = v; p = q; } } p = { x: p.x, y: p.y }; } u.dep = p; Object.assign(u, f(p)); }); });
    const near = (u, p, L) => L.some(t => Math.hypot(p.x - t.x, p.y - t.y) - u.r - t.r < 1.1);
    const sep = u => { u.eng.forEach(t => t.eng.delete(u)); u.eng.clear(); };
    const kill = (t, by) => { if (t.alive && !nm(t)) { t.alive = false; sep(t); kills[by].push(t); if (t.name === "Land Raider Redeemer" || ["Trukk", "Exocrine", "Haruspex", "Redemptor Dreadnought", "Screamer-Killer", "Big Mek Dakkarig"].includes(t.name)) if (d6() === 6) U.filter(x => x.alive && x.on && x !== t && dist(x, t) <= 6).forEach(x => { hurt(x, t.name === "Land Raider Redeemer" ? d6() : 2, true); kill(x, 1 - x.side); });
      [...inside].filter(([, k]) => k === t).forEach(([u]) => { inside.delete(u); u.on = true; u.x = t.x + rnd() * 4 - 2; u.y = t.y + rnd() * 4 - 2; u.bs = true; u.noch = true; let k = 0; for (let i = nm(u); i > 0; i--) if (d6() <= 2) k++; hurt(u, k, true); kill(u, 1 - u.side); }); } };
    const ocAt = (o, sd, ex) => U.reduce((a, u) => a + (u.alive && u.on && u.side === sd && u !== ex && !u.bs && onObj(u, o, u.r) ? u.g.reduce((q, g) => q + g.n * g.OC, 0) : 0), 0);
    const sec = [[], []], ctrl = [null, null, null, null, null];
    const holds = () => { OBJ.forEach((o, i) => { const a = ocAt(o, 0), b = ocAt(o, 1); if (a > b) ctrl[i] = 0; else if (b > a) ctrl[i] = 1; else if (a && b) ctrl[i] = null; else if (!(ctrl[i] != null && sec[ctrl[i]].includes(i))) ctrl[i] = null; }); return [0, 1].map(sd => ctrl.filter(x => x === sd).length); };
    const home = [0, 4]; let kills;
    const primary = sd => { holds(); const mine = ctrl.map((c, i) => c === sd ? i : -1).filter(i => i >= 0), hm = mine.includes(home[sd]); const v = Math.min(15, mine.reduce((a, i) => a + 3 + (hm && i !== home[sd] ? 2 : 0), 0)); prim[sd] += v; vp[sd] += v; };
    for (let rd = 1; rd <= 5; rd++) for (const sd of [firstSide, 1 - firstSide]) {
      kills = [[], []]; const st = style[sd]; evc = new Map();
      const my = () => live(sd), en = () => live(1 - sd);
      U.forEach(u => { if (u.side === sd) { u.bs = false; u.moved = 0; u.adv = false; u.fell = false; u.shot = false; u.noch = false; u.ch = false; } u.fought = false; });
      if (fac[sd] === "O") { const go = !once[sd] && (rd >= 3 || (rd === 2 && en().some(t => my().some(u => dist(u, t) < 16)))); my().forEach(u => { u.riled = u.riled > 0 ? u.riled - 1 : 0; }); if (go) { once[sd] = true; U.filter(u => u.side === sd).forEach(u => { u.riled = 1; }); } }
      const advCh = fac[sd] === "S" && rd === 2, advSh = fac[sd] === "S" && rd === 1;
      my().forEach(u => { if (u.has("Painboy") && u.g.some(g => g.dn === "Painboy" && g.n)) { const g = u.g[0]; g.n = Math.min(g.max, g.n + 3); } const half = u.tot === 1 ? wleft(u) * 2 <= u.maxW : nm(u) * 2 <= u.tot; if (half) { const L = Math.min(...u.g.filter(g => g.n).map(g => g.LD)); let r = d6() + d6(); if (fac[sd] === "T") r = Math.max(r, d6() + d6()); if (r < L) u.bs = true; } });
      if (fac[1 - sd] === "T" && !once[1 - sd] && rd === 2) { once[1 - sd] = true; my().forEach(u => { if (d6() + d6() - 1 < Math.min(...u.g.filter(g => g.n).map(g => g.LD))) u.bs = true; }); }
      if (rd >= 2 && rd <= 4) primary(sd);
      // ---- movimento
      const cards = ["kill", "kobj", "nml", "beh", "ass"], card = cards[Math.floor(rnd() * 5)], startOn = new Set(en().filter(t => OBJ.some(o => onObj(t, o, t.r))));
      [...inside].filter(([u]) => u.side === sd).forEach(([u, t]) => { if (!t.alive) return; const dn = Math.min(...en().map(e => dist(t, e)), 99); if (dn < 3 + u.M + 8 && !t.cap.ramp) { inside.delete(u); u.on = true; u.x = t.x; u.y = t.y + (sd ? -1 : 1) * (t.r + u.r); if (near(u, u, en())) { u.on = false; inside.set(u, t); } } });
      if (rd >= 2) U.filter(u => u.side === sd && u.alive && u.ds && !u.on && !inside.has(u)).forEach(u => { let b = null, bv = -1e9; for (let i = 0; i < 60; i++) { const p = { x: 2 + rnd() * 40, y: 2 + rnd() * 56 }; const E = en(); if (E.some(t => Math.hypot(p.x - t.x, p.y - t.y) - u.r - t.r < 9)) continue; const v = Math.max(0, ...E.map(t => shootEV(u, p, t, false, false, false))) + Math.max(0, ...E.map(t => pch(Math.hypot(p.x - t.x, p.y - t.y) - u.r - t.r) * meleeEV(u, t, true))); if (v > bv) { bv = v; b = p; } } if (b) { Object.assign(u, b); u.on = true; u.moved = 9; u.justIn = rd; } });
      const order = my().filter(u => u.justIn !== rd).sort((a, b) => (b.cap ? 1 : 0) - (a.cap ? 1 : 0) || rnd() - 0.5);
      const pick = u => {
        const E = en(), was = u.eng.size > 0, D6 = d6(), cargo = [...inside].some(([, t]) => t === u), cand = [[u.x, u.y, 0]];
        const push = (x, y, k) => { x = Math.min(W - 1, Math.max(1, x)); y = Math.min(H - 1, Math.max(1, y)); cand.push([x, y, k]); };
        const reach = k => k === 2 ? u.M + D6 : u.M, dirs = 12, a0 = rnd() * 6.28;
        for (let i = 0; i < dirs; i++) { const a = a0 + i * 6.283 / dirs; push(u.x + Math.cos(a) * u.M, u.y + Math.sin(a) * u.M, 1); push(u.x + Math.cos(a) * u.M * 0.5, u.y + Math.sin(a) * u.M * 0.5, 1); }
        OBJ.map(o => ({ x: o[0], y: o[1] })).concat(E.map(t => { const d = cd(u, t) || 1, k = Math.max(0, (d - u.r - t.r - 1.3) / d); return { x: u.x + (t.x - u.x) * k, y: u.y + (t.y - u.y) * k }; })).forEach(p => { const d = Math.hypot(p.x - u.x, p.y - u.y); if (d < 0.1) return; [1, 2].forEach(k => { if (k === 2 && (was || d <= u.M)) return; const q = Math.min(1, reach(k) / d); push(u.x + (p.x - u.x) * q, u.y + (p.y - u.y) * q, k); }); });
        let b = cand[0], bv = -1e9; const oc = u.g.reduce((q, g) => q + g.n * g.OC, 0), oth = OBJ.map(o => [ocAt(o, sd, u), ocAt(o, 1 - sd)]);
        cand.forEach(c => { const p = { x: c[0], y: c[1] }, mv = c[2]; if (mv && near(u, p, E)) return; const stay = !mv, inE = was && stay, fell = was && mv, adv = mv === 2; let v = 0;
          const d0 = Math.hypot(p.x - u.x, p.y - u.y), still = d0 <= 3, canS = !fell; const ship = [...inside].filter(([, t]) => t === u).map(([r]) => r);
          if (canS) v += st.dmg * Math.max(0, ...E.filter(t => inE ? (u.eng.has(t)) : !t.eng.size).map(t => shootEV(u, p, t, still, adv && !advSh, inE)));
          if (inE) v += st.ch * Math.max(...[...u.eng].map(t => meleeEV(u, t, false)));
          else if (!fell && (!adv || u.riled || advCh) && !u.noch) v += st.ch * Math.max(0, ...E.map(t => { const m = meleeEV(u, t, true); return m < 4 ? 0 : pch(Math.hypot(p.x - t.x, p.y - t.y) - u.r - t.r) * (m - 0.35 * meleeEV(t, u, false)); }));
          else v += 0;
          if (ship.length) v += Math.max(...E.map(t => -Math.max(0, Math.hypot(p.x - t.x, p.y - t.y) - u.r - t.r - 9)), -40) * 0.8;
          let far = 1e9; OBJ.forEach((o, i) => { const [m, e] = oth[i], w = i === home[1 - sd] ? 0.8 : 1; if (onObj(p, o, u.r)) { if (!u.bs && m <= e && m + oc > e) v += st.obj * w; else if (!u.bs && m <= e) v += st.obj * 0.25; } if (m <= e) far = Math.min(far, Math.hypot(p.x - o[0], p.y - o[1])); });
          if (far < 1e9) v -= far * 0.6; else v -= Math.min(...E.map(t => Math.hypot(p.x - t.x, p.y - t.y)), 40) * 0.3;
          let th = 0; E.forEach(t => { th += 0.5 * shootEV(t, t, Object.assign(Object.create(u), p), true, false, false) + 0.5 * pch(Math.hypot(p.x - t.x, p.y - t.y) - u.r - t.r - t.M) * meleeEV(t, u, true); }); v -= st.th * Math.min(th, u.pts * 1.2);
          if (v > bv) { bv = v; b = c; } });
        if (b[2]) { if (u.eng.size) { u.fell = true; sep(u); } u.moved = Math.hypot(b[0] - u.x, b[1] - u.y); u.x = b[0]; u.y = b[1]; u.adv = b[2] === 2; }
        if (u.cap && u.cap.ramp && !u.adv && !u.fell) [...inside].filter(([, t]) => t === u).forEach(([r]) => { const dn = Math.min(...E.map(e => dist(u, e)), 99), ob = OBJ.some((o, i) => i !== home[sd] && onObj(u, o, u.r)); if (dn < 11 || ob || rd >= 3) { inside.delete(r); r.on = true; const e = E.slice().sort((x, y) => dist(u, x) - dist(u, y))[0] || { x: u.x, y: u.y + 1 }, d = cd(u, e) || 1; r.x = u.x + (e.x - u.x) / d * (u.r + r.r + 0.2); r.y = u.y + (e.y - u.y) / d * (u.r + r.r + 0.2); if (near(r, r, E)) { r.x = u.x; r.y = u.y; } r.moved = 9; r.out = rd * 2 + sd; } });
      };
      order.forEach(u => { if (u.alive && u.on) pick(u); });
      holds(); my().forEach(u => { if (["Gretchin"].includes(u.name) || u.has("Ancient")) OBJ.forEach((o, i) => { if (ctrl[i] === sd && onObj(u, o, u.r) && !sec[sd].includes(i)) { sec[sd].push(i); sec[1 - sd] = sec[1 - sd].filter(x => x !== i); } }); });
      // ---- tiro (quem vai no Trukk dispara de lá)
      const shooters = my().concat([...inside].filter(([u, t]) => u.side === sd && t.alive && t.cap.deck).map(([u]) => u)).sort(() => rnd() - 0.5);
      shooters.forEach(u => { if (!u.alive || u.fell) return; const pos = inside.get(u) || u, inE = pos.eng.size > 0; evc = new Map(); let b = null, bv = 0; const E = en().filter(t => inE ? pos.eng.has(t) : !t.eng.size); E.forEach(t => { const v = shootEV(u, pos, t, pos.moved <= 3, pos.adv && !advSh, inE) * (0.9 + rnd() * 0.2); if (v > bv) { bv = v; b = t; } }); if (!b) return;
        const d = dist(pos, b), sv = see(pos, b); u.shot = true; pos.shot = true; const obj = OBJ.some(o => onObj(u, o, u.r) || onObj(b, o, b.r));
        u.g.forEach(g => g.r.forEach(sl => { const n = cnt(g, sl); if (!n || !nm(b)) return; const cc = w => ({ cover: sv === 1, still: pos.moved <= 3, half: d <= w.range / 2, d12: d <= 12, obj, bigmv: inE && u.mv }); let w = null, wv = -1; sl.alt.forEach(x => { if (x.range < d || (pos.adv && !(x.assault || u.riled || advSh)) || (inE && !u.mv && !x.cq)) return; const v = ev(u, x, n, b, cc(x)); if (v > wv) { wv = v; w = x; } }); if (w) attack(u, w, n, b, cc(w)); })); kill(b, sd); if (!nm(u)) kill(u, 1 - sd);
        if (u.alive && b.alive && u.name === "Screamer-Killer" && d6() + d6() - 1 < b.g[0].LD) b.bs = true; });
      evc = new Map();
      // ---- charge
      my().sort(() => rnd() - 0.5).forEach(u => { if (!u.alive || u.eng.size || u.fell || u.noch || (u.adv && !u.riled && !advCh)) return; let b = null, bv = 3; en().forEach(t => { const d = dist(u, t); if (d > 13) return; const m = meleeEV(u, t, true), onO = OBJ.some(o => onObj(t, o, t.r)) ? 8 : 0, v = pch(d) * (m - 0.35 * meleeEV(t, u, false) + (m > 3 ? onO : 0)); if (v > bv) { bv = v; b = t; } }); if (!b) return; if (d6() + d6() + (u.has("Bannernob") ? 1 : 0) >= dist(u, b) - 1) { const d = cd(u, b) || 1, k = (d - u.r - b.r - 0.5) / d; u.x += (b.x - u.x) * k; u.y += (b.y - u.y) * k; u.eng.add(b); b.eng.add(u); u.ch = true; } });
      // ---- combate: Fights First, depois alternado a começar no adversário de quem joga
      const fight = u => { u.fought = true; const T = [...u.eng].filter(t => t.alive); if (!T.length) return; const t = T.sort((a, b) => meleeEV(u, b, u.ch) - meleeEV(u, a, u.ch))[0]; const c = { chA: u.ch }; u.g.forEach(g => g.m.forEach(sl => { const n = cnt(g, sl); if (!n || !nm(t)) return; const [w] = best(u, sl, n, t, c); attack(u, w, n, t, c); })); evc = new Map(); kill(t, u.side); if (!nm(u)) kill(u, 1 - u.side); };
      for (const pass of [u => u.ch || u.ff, () => true]) { let who = sd, idle = 0; while (idle < 2) { const L = live(who).filter(u => u.eng.size && !u.fought && pass(u)); if (L.length) { idle = 0; fight(L.sort((a, b) => b.pts - a.pts)[0]); } else idle++; who = 1 - who; } }
      // ---- pontos
      const h2 = holds(); if (rd <= 2 && h2[sd] > h2[1 - sd]) { vp[sd] += 2; prim[sd] += 2; } if (rd === 5) primary(sd);
      const K = kills[sd].length; vp[sd] += card === "kill" ? [0, 2, 4, 5][Math.min(3, K)] : card === "kobj" ? [0, 3, 5][Math.min(2, kills[sd].filter(t => startOn.has(t)).length)] : card === "nml" ? ([1, 2, 3].filter(i => ctrl[i] === sd).length >= 2 ? 5 : 0) : card === "beh" ? [0, 3, 5][Math.min(2, my().filter(u => !u.bs && (sd ? u.y < 12 : u.y > 48)).length)] : kills[sd].some(t => t.char || ["Nazdreg", "Big Mek Dakkarig"].includes(t.name)) ? 5 : 0;
    }
    return { vp, left: [0, 1].map(k => U.filter(u => u.side === k && u.alive).reduce((a, u) => a + u.pts * wleft(u) / u.maxW, 0) / U.filter(u => u.side === k).reduce((a, u) => a + u.pts, 0)), U: U.map(u => [u.side, u.name, u.alive]) };
  }
  return { game, make, ev, attack, weapon, wleft, avg };
}

if (!isMainThread) {
  const { jobs, ds } = workerData;
  parentPort.postMessage(jobs.map(j => { const e = engine(j.seed, ds, j.alt), o = { k: j.k, n: j.n, win: 0, draw: 0, first: 0, vpA: 0, vpB: 0, lA: 0, lB: 0, close: 0 }; for (let i = 0; i < j.n; i++) { const f = i % 2, r = e.game(j.a, j.b, f), d = r.vp[0] - r.vp[1]; if (d > 0) o.win++; else if (!d) o.draw++; if ((f ? -d : d) > 0) o.first++; o.vpA += r.vp[0]; o.vpB += r.vp[1]; o.lA += r.left[0]; o.lB += r.left[1]; if (Math.abs(d) <= 10) o.close++; } return o; }));
} else {
  const load = () => { const { loadApp } = require(path.join(__dirname, "../tests/helpers.js")), w = loadApp({ page: "mesa.html" }); return { ds: JSON.parse(w.eval("JSON.stringify(allDatasheets(library))")), ex: JSON.parse(w.eval("JSON.stringify(EXERCITOS)")) }; };
  const run = (jobs, ds) => { const parts = [], C = Math.max(1, Math.min(8, os.cpus().length - 2)); jobs.forEach(j => { for (let i = 0; i < C; i++) (parts[i] = parts[i] || []).push(Object.assign({}, j, { n: Math.ceil(j.n / C / 2) * 2, seed: j.seed + i * 7919 })); }); return Promise.all(parts.map(p => new Promise((ok, no) => { const w = new Worker(__filename, { workerData: { jobs: p, ds } }); w.on("message", ok); w.on("error", no); }))).then(rs => jobs.map((_, i) => rs.map(r => r[i]).reduce((a, b) => { const o = { k: a.k }; Object.keys(b).forEach(k => { if (k !== "k") o[k] = a[k] + b[k]; }); return o; }))); };
  module.exports = { load, run, engine };
  if (require.main === module) (async () => {
    const N = +process.argv[2] || 400, { ds, ex } = load(), lists = ex.filter(a => !process.argv[3] || a.size === process.argv[3]), jobs = [];
    [...new Set(lists.map(a => a.size))].forEach(z => { const L = lists.filter(a => a.size === z); [false, true].forEach(alt => { for (let i = 0; i < L.length; i++) for (let j = i + 1; j < L.length; j++) if (L[i].faction !== L[j].faction) jobs.push({ k: z + ": " + [L[i], L[j]].map(a => a.faction + (a.kind ? " " + a.kind : "")).join(" - "), a: L[i].units, b: L[j].units, n: N / 2, seed: 1000 + jobs.length * 101, alt }); }); });
    const sum = {}; (await run(jobs, ds)).forEach(r => { const t = sum[r.k] = sum[r.k] || { k: r.k }; Object.keys(r).forEach(k => { if (k !== "k") t[k] = (t[k] || 0) + r[k]; }); });
    Object.values(sum).forEach(r => console.log(r.k.padEnd(80), "vitórias " + String(Math.round(100 * (r.win + r.draw / 2) / r.n)).padStart(3) + "%", " VP " + (r.vpA / r.n).toFixed(0) + "-" + (r.vpB / r.n).toFixed(0), " sobra " + Math.round(100 * r.lA / r.n) + "%-" + Math.round(100 * r.lB / r.n) + "%", " renhidos " + Math.round(100 * r.close / r.n) + "%", " 1.º a jogar ganha " + Math.round(100 * r.first / r.n) + "%"));
    process.exit();
  })();
}
