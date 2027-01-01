import { configDefaults, defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    setupFiles: ["./src/test/load-env.ts"],
    exclude: [
      ...configDefaults.exclude,
      "scripts/**",
      "**/*.{router,query,model,service}.spec.ts",
      "**/*-{sweep,reminder}.spec.ts",
      "**/{claim-reminders,team.middleware,user.controller,set-role,admin-endpoints,rate-limit}.spec.ts",
    ],
  },
});
