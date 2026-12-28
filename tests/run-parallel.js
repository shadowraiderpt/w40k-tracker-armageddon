// Igual ao npm test, mas com vários ficheiros ao mesmo tempo: node run-parallel.js
const fs = require("fs"), os = require("os"), { spawn } = require("child_process");
const files = fs.readdirSync(__dirname).filter(f => f.endsWith(".test.js")); let ok = 0, bad = 0, open = 0, i = 0;
const go = () => { while (open < Math.max(2, Math.floor(os.cpus().length / 2)) && i < files.length) { const f = files[i++]; open++; let out = "";
  const p = spawn(process.execPath, [f], { cwd: __dirname }); p.stdout.on("data", d => out += d); p.stderr.on("data", d => out += d);
  p.on("close", code => { open--; const m = out.match(/(\d+) passaram, (\d+) falharam/); if (!m || code) { bad += m ? Number(m[2]) || 1 : 1; console.log(f + "\n" + out.split("\n").filter(l => !/✓/.test(l)).join("\n").slice(0, 1500)); } if (m) ok += Number(m[1]); if (i >= files.length && !open) { console.log(files.length + " ficheiros: " + ok + " passaram, " + bad + " falharam"); process.exitCode = bad ? 1 : 0; } else go(); }); } };
go();
