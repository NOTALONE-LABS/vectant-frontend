// Rewrites spacing utilities that are not on the design scale (e.g. `size-2.5`) into bracketed pixel values.
import { readFileSync, writeFileSync, readdirSync, statSync } from "node:fs";
import { join } from "node:path";
const SCALE = new Set(["0", "0.5", "1", "1.5", "2", "3", "4", "5", "6", "8", "10", "12", "16", "20", "24"]);
const PREFIX = "-?(?:p|px|py|pt|pb|ps|pe|pl|pr|m|mx|my|mt|mb|ms|me|ml|mr|gap|gap-x|gap-y|space-x|space-y|size|w|h|min-w|min-h|max-w|max-h|inset|inset-x|inset-y|top|left|right|bottom|start|end|translate-x|translate-y|scroll-m|scroll-p|basis)";
const re = new RegExp(`(?<=["'\`\\s:])(${PREFIX})-(\\d+(?:\\.\\d+)?)(?=["'\`\\s])`, "g");
const walk = (d) => readdirSync(d).flatMap((f) => { const p = join(d, f); return statSync(p).isDirectory() ? walk(p) : /\.tsx?$/.test(p) ? [p] : []; });
let changed = 0;
for (const file of process.argv.slice(2).flatMap(walk)) {
  const src = readFileSync(file, "utf8");
  const out = src.replace(re, (m, pre, n) => (SCALE.has(n) ? m : `${pre}-[${Number(n) * 4}px]`));
  if (out !== src) { writeFileSync(file, out); changed++; console.log(file); }
}
console.log(`${changed} files changed`);
