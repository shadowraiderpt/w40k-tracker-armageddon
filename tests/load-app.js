// Carrega o index.html real dentro de um jsdom, para os testes chamarem as
// MESMAS funções que a app usa no browser (nada reimplementado à parte).
//
// Declarações `function foo(){}` no topo do <script> tornam-se propriedades
// de `window` automaticamente (script clássico, não module) — dá para
// chamar window.renderAttackCycle, window.addUnitToPlayer, etc. diretamente.
// Mas `const`/`let` do topo (state, library, RAW_UNITS) NÃO viram
// propriedades de window; por isso injeta-se um <script> extra a seguir ao
// principal que os copia para window — funciona porque scripts clássicos no
// mesmo documento partilham o mesmo scope léxico de topo.
const fs = require("fs");
const path = require("path");
const { JSDOM } = require("jsdom");

// opts.legacyUnits: usa as fichas de setembro de 2026 (tests/fixtures) em vez das atuais —
// só para testar mecanismos do motor que nenhuma ficha atual usa.
// opts.page: outra página da app (ex: "mesa.html").
function loadApp(opts) {
  opts = opts || {};
  const htmlPath = path.join(__dirname, "..", opts.page || "index.html");
  let html = fs.readFileSync(htmlPath, "utf8");

  // jsdom (sem resourceLoader) não carrega <script src> externos — version.js
  // é inline aqui para o bridge/testes poderem ler window.APP_VERSION tal
  // como o browser real o carrega via <script src="./version.js">.
  const versionJs = fs.readFileSync(path.join(__dirname, "..", "version.js"), "utf8");
  html = html.replace('<script src="./version.js"></script>', () => "<script>" + versionJs + "</script>");
  // motor.js, pela mesma razão (função no replace: o código tem "$&" e afins).
  let motorJs = fs.readFileSync(path.join(__dirname, "..", "motor.js"), "utf8");
  if (opts.legacyUnits) {
    const fx = fs.readFileSync(path.join(__dirname, "fixtures", "units-2026-09.js"), "utf8");
    const a = motorJs.indexOf("const RAW_UNITS = {"), b = motorJs.indexOf("\n};\n", a) + 4;
    motorJs = motorJs.slice(0, a) + fx.slice(fx.indexOf("const RAW_UNITS = {")) + motorJs.slice(b);
  }
  html = html.replace('<script src="./motor.js"></script>', () => "<script>" + motorJs + "</script>");

  ["regras.js", "mesa.js"].forEach(f => {
    html = html.replace('<script src="./' + f + '"></script>', () => "<script>" + fs.readFileSync(path.join(__dirname, "..", f), "utf8") + "</script>");
  });

  const bridge = "\n<script>\n" +
    "window.__state = state;\n" +
    "window.__library = library;\n" +
    "window.__RAW_UNITS = RAW_UNITS;\n" +
    "window.__emptyCycle = emptyCycle;\n" +
    "window.APP_VERSION = typeof APP_VERSION !== 'undefined' ? APP_VERSION : null;\n" +
    "</script>\n";
  if (!html.includes("</body>")) throw new Error("index.html sem </body> — layout mudou, ajustar load-app.js");
  html = html.replace("</body>", bridge + "</body>");

  const dom = new JSDOM(html, {
    url: "http://localhost/",
    runScripts: "dangerously",
    beforeParse: opts.beforeParse,
  });
  return dom.window;
}

module.exports = { loadApp };
