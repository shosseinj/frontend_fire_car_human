import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    environment: "node",
    include: ["src/app/utils/logConfidence.test.ts", "src/app/utils/dateUtils.test.ts"],
  },
});
