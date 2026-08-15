import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    environment: "node",
    include: [
      "src/app/utils/permissionGrants.test.ts",
      "src/app/services/userCreationWorkflow.test.ts",
      "src/app/utils/permissions.phase2.test.ts",
    ],
  },
});
