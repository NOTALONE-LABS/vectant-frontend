import { fileURLToPath } from "node:url";
import { configDefaults, defineConfig } from "vitest/config";

export default defineConfig({
  resolve: { alias: { "@": fileURLToPath(new URL("./src", import.meta.url)) } },
  test: {
    // Parallel worktrees live under .claude/; their tests are not this checkout's.
    exclude: [...configDefaults.exclude, ".claude/**", "design/**"],
  },
});
