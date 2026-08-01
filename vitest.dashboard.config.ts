import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    environment: "node",
    include: [
      "src/app/components/hooks/detectionStore.test.ts",
      "src/app/components/hooks/detectionPayload.test.ts",
      "src/app/components/hooks/recentDetectionsSync.test.ts",
      "src/app/services/websocketManager.test.ts",
      "src/app/utils/logReclassification.test.ts",
      "src/app/utils/logMedia.test.ts",
      "src/app/utils/logConfidence.test.ts",
      "src/app/utils/dateUtils.test.ts",
      "src/app/utils/personnelImageResults.test.ts",
    ],
  },
});
