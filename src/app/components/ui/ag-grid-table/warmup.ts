let agGridWarmupPromise: Promise<unknown> | null = null;

/**
 * Starts downloading/compiling the shared AG Grid entry without rendering it.
 * This moves the expensive first development compile away from route click.
 * The promise is shared so the grid is warmed only once per browser session.
 */
export function warmupAGGridTable(): Promise<unknown> {
  if (!agGridWarmupPromise) {
    agGridWarmupPromise = import("./index").catch((error) => {
      agGridWarmupPromise = null;
      throw error;
    });
  }
  return agGridWarmupPromise;
}
