import { configDefaults, defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    globalSetup: ["./src/test/global-setup.ts"],
    setupFiles: ["./src/test/load-env.ts"],
    fileParallelism: false,
    exclude: [...configDefaults.exclude, "**/.stryker-tmp/**"],
  },
});
