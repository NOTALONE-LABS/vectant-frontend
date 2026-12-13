import { defineConfig, configDefaults } from "vitest/config";

export default defineConfig({
  test: {
    // Parallel worktrees live under .claude/; their tests are not this checkout's.
    exclude: [...configDefaults.exclude, ".claude/**", "design/**"],
  },
});
