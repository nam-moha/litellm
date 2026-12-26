/**
 * Fork-only: keeps src/i18n/locales/vi.json in step with en.json.
 *
 *   node scripts/i18n-vi.mjs                    count what upstream added, reworded, or removed
 *   node scripts/i18n-vi.mjs --json             print { "key.path": "English" } still to translate
 *   node scripts/i18n-vi.mjs --apply file.json  merge { "key.path": "Vietnamese" }, drop removed keys
 *
 * Reworded text is found by comparing en.json with its version at the last commit that touched vi.json.
 * shortcut: committing vi.json before translating every reworded key hides the rest, so apply them all at once.
 */
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";

const root = path.resolve(import.meta.dirname, "..");
const EN = "src/i18n/locales/en.json";
const VI = "src/i18n/locales/vi.json";
const git = (...args) => execFileSync("git", args, { cwd: root, encoding: "utf8", maxBuffer: 1 << 26 });
const readJson = (file) => JSON.parse(fs.readFileSync(path.resolve(root, file), "utf8"));

const flatten = (node, prefix = "") =>
  Object.entries(node).flatMap(([key, value]) =>
    typeof value === "string" ? [[prefix + key, value]] : flatten(value, `${prefix}${key}.`),
  );

// Vietnamese has one plural form, so i18next never reads a _one key.
const en = new Map(flatten(readJson(EN)).filter(([key]) => !key.endsWith("_one")));
const vi = new Map(flatten(readJson(VI)));

const lastTranslated = git("log", "-1", "--format=%H", "--", VI).trim();
const before = new Map(lastTranslated ? flatten(JSON.parse(git("show", `${lastTranslated}:./${EN}`))) : []);

const added = [...en.keys()].filter((key) => !vi.has(key));
const reworded = [...en].filter(([key, text]) => vi.has(key) && before.has(key) && before.get(key) !== text);
const removed = [...vi.keys()].filter((key) => !en.has(key));

const [mode, file] = process.argv.slice(2);
if (mode === "--json") {
  const keys = [...added, ...reworded.map(([key]) => key)];
  console.log(JSON.stringify(Object.fromEntries(keys.map((key) => [key, en.get(key)])), null, 2));
} else if (mode === "--apply") {
  const translated = Object.entries(JSON.parse(fs.readFileSync(file, "utf8")));
  const unknown = translated.filter(([key]) => !en.has(key)).map(([key]) => key);
  if (unknown.length) throw new Error(`Not in en.json: ${unknown.join(", ")}`);
  translated.forEach(([key, text]) => vi.set(key, text));
  const output = {};
  for (const key of en.keys()) {
    if (!vi.has(key)) continue;
    const parts = key.split(".");
    const leaf = parts.pop();
    parts.reduce((group, part) => (group[part] ??= {}), output)[leaf] = vi.get(key);
  }
  fs.writeFileSync(path.join(root, VI), `${JSON.stringify(output, null, 2)}\n`);
  console.log(`vi.json: ${translated.length} applied, ${removed.length} removed`);
} else {
  console.log(
    `vi.json: ${added.length} to add, ${reworded.length} reworded upstream, ${removed.length} removed upstream`,
  );
}
