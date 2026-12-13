// Regenerates src/components/brand/logo-paths.ts from the design hand-off.
import fs from "node:fs";
const svg = fs.readFileSync("design/brand/logo/lockup.svg", "utf8");
const paths = [...svg.matchAll(/ d="([^"]+)"/g)].map((m) => m[1]);
const transform = svg.match(/transform="([^"]+)"/)[1];
const bars = paths[0].split(/(?=M)/).map((d) => d.trim());
fs.writeFileSync(
  "src/components/brand/logo-paths.ts",
  `// Generated from design/brand/logo/lockup.svg by scripts/sync-logo.mjs. Do not edit by hand.
export const SYMBOL_BARS = ${JSON.stringify(bars)};
export const WORDMARK_TRANSFORM = ${JSON.stringify(transform)};
export const WORDMARK_PATH = ${JSON.stringify(paths[1])};
`,
);
