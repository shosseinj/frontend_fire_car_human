import { gzipSync } from "node:zlib";
import { spawn } from "node:child_process";
import { readFile, rm, stat } from "node:fs/promises";
import http from "node:http";
import { mkdtemp } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

const binaryContents = Buffer.alloc(768 * 1024, 0x41);
const binaryArchive = gzipSync(binaryContents);
const installerPath = fileURLToPath(
  new URL("./ensure-frontend-ffmpeg.mjs", import.meta.url),
);

const server = http.createServer((request, response) => {
  if (request.url === "/missing.gz") {
    response.statusCode = 404;
    response.end();
    return;
  }
  if (request.url === "/binary.gz") {
    response.setHeader("Content-Length", String(binaryArchive.length));
    response.end(binaryArchive);
    return;
  }
  response.statusCode = 404;
  response.end();
});

await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
const address = server.address();
if (!address || typeof address === "string") throw new Error("Mock server did not start");

const temporaryRoot = await mkdtemp(join(tmpdir(), "frontend-ffmpeg-installer-"));
try {
  const baseUrl = `http://127.0.0.1:${address.port}`;
  const child = spawn(process.execPath, [installerPath, "--strict"], {
    cwd: temporaryRoot,
    env: {
      ...process.env,
      FRONTEND_FFMPEG_PATH: "",
      FFMPEG_PATH: "",
      FRONTEND_FFMPEG_SKIP_VERIFY: "1",
      FRONTEND_FFMPEG_IGNORE_SYSTEM_PATH: "1",
      FRONTEND_FFMPEG_DOWNLOAD_URLS: `${baseUrl}/missing.gz,${baseUrl}/binary.gz`,
    },
    stdio: "inherit",
  });
  const exitCode = await new Promise((resolve) => child.once("close", resolve));
  if (exitCode !== 0) throw new Error(`Installer exited with code ${exitCode}`);

  const installDirectory = join(
    temporaryRoot,
    "vendor",
    "ffmpeg",
    `${process.platform}-${process.arch}`,
  );
  const executablePath = join(
    installDirectory,
    process.platform === "win32" ? "ffmpeg.exe" : "ffmpeg",
  );
  const executableStat = await stat(executablePath);
  if (!executableStat.isFile() || executableStat.size !== binaryContents.length) {
    throw new Error("Installed FFmpeg file does not match the downloaded test asset");
  }

  const marker = JSON.parse(
    await readFile(join(installDirectory, "installation.json"), "utf8"),
  );
  if (!String(marker.source).endsWith("/binary.gz")) {
    throw new Error("Installer did not record the successful fallback mirror");
  }

  console.log("[frontend-ffmpeg] Mirror fallback integration test passed.");
} finally {
  server.close();
  await rm(temporaryRoot, { recursive: true, force: true });
}
