import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    environment: "node",
    include: [
      "src/app/fire-logs/**/*.test.ts",
      "src/app/components/modals/cameraModalUtils.test.ts",
      "src/app/components/ui/ComboBox.quality.test.ts",
      "src/app/utils/apiError.test.ts",
      "src/app/utils/apiResponse.test.ts",
    ],
  },
});
