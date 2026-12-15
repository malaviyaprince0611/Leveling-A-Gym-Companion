// One-off: erase TS syntax from src/**/*.{js,jsx} in place via the TS compiler.
// JSX is preserved (Vite handles it); only type syntax is removed.
import ts from "typescript";
import fs from "node:fs";
import path from "node:path";

const files = [];
function walk(dir) {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) walk(p);
    else if (/\.(js|jsx)$/.test(e.name)) files.push(p);
  }
}
walk("src");

let changed = 0;
const errors = [];
for (const file of files) {
  const text = fs.readFileSync(file, "utf8");
  let out;
  try {
    out = ts.transpileModule(text, {
      fileName: file.replace(/\.jsx$/, ".tsx").replace(/\.js$/, ".ts"),
      reportDiagnostics: true,
      compilerOptions: {
        target: ts.ScriptTarget.ES2020,
        module: ts.ModuleKind.ESNext,
        jsx: ts.JsxEmit.Preserve,
        isolatedModules: true,
      },
    });
  } catch (e) {
    errors.push(file + " :: EXCEPTION " + e.message);
    continue;
  }
  const diags = (out.diagnostics || []).filter(d => d.category === ts.DiagnosticCategory.Error);
  if (diags.length) {
    errors.push(file + " :: " + diags.map(d => ts.flattenDiagnosticMessageText(d.messageText, " ")).join("; "));
    continue;
  }
  if (out.outputText !== text) {
    fs.writeFileSync(file, out.outputText);
    changed++;
  }
}
console.log(`changed ${changed}/${files.length} files`);
errors.forEach(e => console.log("ERR", e));
