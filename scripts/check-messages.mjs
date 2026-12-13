// Fails when the languages do not have identical namespaces and keys, or a value is empty.
import fs from "node:fs";

const flatten = (obj, prefix = "") =>
  Object.entries(obj).flatMap(([k, v]) => (v && typeof v === "object" ? flatten(v, `${prefix}${k}.`) : [[`${prefix}${k}`, v]]));

const locales = fs.readdirSync("messages").filter((d) => fs.statSync(`messages/${d}`).isDirectory());
const keys = {};
let failed = false;
for (const l of locales) {
  keys[l] = new Map();
  for (const f of fs.readdirSync(`messages/${l}`).filter((f) => f.endsWith(".json"))) {
    for (const [k, v] of flatten(JSON.parse(fs.readFileSync(`messages/${l}/${f}`, "utf8")), `${f.slice(0, -5)}.`)) {
      keys[l].set(k, v);
      if (typeof v !== "string" || !v.trim()) {
        failed = true;
        console.error(`${l}: ${k} is empty or not a string`);
      }
    }
  }
}
const all = new Set(Object.values(keys).flatMap((m) => [...m.keys()]));
for (const l of locales) {
  const missing = [...all].filter((k) => !keys[l].has(k));
  if (missing.length) {
    failed = true;
    console.error(`${l} is missing ${missing.length}: ${missing.join(", ")}`);
  }
}
if (failed) process.exit(1);
console.log(`Messages match across ${locales.join(", ")} (${all.size} keys).`);
