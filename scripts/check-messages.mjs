// Fails when the locale files do not have identical keys.
import fs from "node:fs";

const flatten = (obj, prefix = "") =>
  Object.entries(obj).flatMap(([k, v]) => (typeof v === "object" ? flatten(v, `${prefix}${k}.`) : [`${prefix}${k}`]));

const files = fs.readdirSync("messages").filter((f) => f.endsWith(".json"));
const keys = Object.fromEntries(files.map((f) => [f, new Set(flatten(JSON.parse(fs.readFileSync(`messages/${f}`, "utf8"))))]));
const all = new Set(Object.values(keys).flatMap((s) => [...s]));
let failed = false;
for (const [file, set] of Object.entries(keys)) {
  const missing = [...all].filter((k) => !set.has(k));
  if (missing.length) {
    failed = true;
    console.error(`${file} is missing: ${missing.join(", ")}`);
  }
}
if (failed) process.exit(1);
console.log(`Messages match across ${files.join(", ")} (${all.size} keys).`);
