import { createReadStream, createWriteStream } from "node:fs";
import {
  chmod,
  copyFile,
  mkdir,
  rename,
  rm,
  stat,
  writeFile,
} from "node:fs/promises";
import { constants } from "node:fs";
import http from "node:http";
import https from "node:https";
import { basename, join } from "node:path";
import { spawn } from "node:child_process";
import { pipeline } from "node:stream/promises";
import { createGunzip } from "node:zlib";

const RELEASE_TAG = "b6.1.1";
const MAX_DOWNLOAD_BYTES = 220 * 1024 * 1024;
const REQUEST_TIMEOUT_MS = 45_000;
const VERIFY_TIMEOUT_MS = 15_000;
const strict = process.argv.includes("--strict");
const printPathOnly = process.argv.includes("--print-path");

const supportedArchitectures = new Set(["x64", "arm64", "ia32", "arm"]);
const supportedPlatforms = new Set(["win32", "linux", "darwin"]);
const executableName = process.platform === "win32" ? "ffmpeg.exe" : "ffmpeg";
const installDirectory = join(
  process.cwd(),
  "vendor",
  "ffmpeg",
  `${process.platform}-${process.arch}`,
);
const executablePath = join(installDirectory, executableName);
const temporaryDownloadPath = `${executablePath}.download`;
const temporaryExecutablePath = `${executablePath}.installing`;

const packageByPlatform = {
  "win32-x64": { packageName: "win32-x64", version: "4.1.0", fileName: "ffmpeg.exe" },
  "win32-ia32": { packageName: "win32-ia32", version: "4.1.0", fileName: "ffmpeg.exe" },
  "linux-x64": { packageName: "linux-x64", version: "4.1.0", fileName: "ffmpeg" },
  "linux-ia32": { packageName: "linux-ia32", version: "4.1.0", fileName: "ffmpeg" },
  "linux-arm": { packageName: "linux-arm", version: "4.1.3", fileName: "ffmpeg" },
  "linux-arm64": { packageName: "linux-arm64", version: "4.1.4", fileName: "ffmpeg" },
  "darwin-x64": { packageName: "darwin-x64", version: "4.1.0", fileName: "ffmpeg" },
  "darwin-arm64": { packageName: "darwin-arm64", version: "4.1.5", fileName: "ffmpeg" },
};

if (printPathOnly) {
  console.log(executablePath);
  process.exit(0);
}

const fail = (message, error) => {
  const detail = error instanceof Error ? ` ${error.message}` : "";
  const rendered = `[frontend-ffmpeg] ${message}${detail}`;
  if (strict) {
    console.error(rendered);
    process.exitCode = 1;
  } else {
    console.warn(
      `${rendered}\n[frontend-ffmpeg] Video conversion will use a configured/system FFmpeg if one is available.`,
    );
  }
};

const isFile = async (path) => {
  try {
    return (await stat(path)).isFile();
  } catch {
    return false;
  }
};

const request = (url, redirectsLeft = 8) =>
  new Promise((resolve, reject) => {
    let parsed;
    try {
      parsed = new URL(url);
    } catch {
      reject(new Error(`Invalid FFmpeg download URL: ${url}`));
      return;
    }

    const client = parsed.protocol === "http:" ? http : https;
    const requestHandle = client.get(
      parsed,
      {
        headers: {
          Accept: "application/octet-stream,*/*;q=0.8",
          "User-Agent": "frontend-video-compatibility-installer/2.0",
        },
      },
      (response) => {
        const status = response.statusCode ?? 0;
        const location = response.headers.location;
        if (status >= 300 && status < 400 && location) {
          response.resume();
          if (redirectsLeft <= 0) {
            reject(new Error("Too many redirects while downloading FFmpeg"));
            return;
          }
          resolve(request(new URL(location, parsed).toString(), redirectsLeft - 1));
          return;
        }
        if (status < 200 || status >= 300) {
          response.resume();
          reject(new Error(`HTTP ${status} while requesting ${parsed.hostname}`));
          return;
        }
        resolve(response);
      },
    );

    requestHandle.setTimeout(REQUEST_TIMEOUT_MS, () => {
      requestHandle.destroy(new Error(`Request to ${parsed.hostname} timed out`));
    });
    requestHandle.once("error", reject);
  });

const download = async (url, destination) => {
  const response = await request(url);
  const declaredLength = Number(response.headers["content-length"] ?? 0);
  if (declaredLength > MAX_DOWNLOAD_BYTES) {
    response.resume();
    throw new Error("FFmpeg download exceeds the configured size limit");
  }

  let downloaded = 0;
  response.on("data", (chunk) => {
    downloaded += chunk.length;
    if (downloaded > MAX_DOWNLOAD_BYTES) {
      response.destroy(new Error("FFmpeg download is too large"));
    }
  });
  await pipeline(response, createWriteStream(destination, { flags: "wx" }));
};

const runExecutable = (command, args) =>
  new Promise((resolve, reject) => {
    const child = spawn(command, args, {
      windowsHide: true,
      stdio: ["ignore", "pipe", "pipe"],
    });
    let output = "";
    let settled = false;

    const timeout = setTimeout(() => {
      if (settled) return;
      settled = true;
      child.kill("SIGKILL");
      reject(new Error("FFmpeg executable verification timed out"));
    }, VERIFY_TIMEOUT_MS);

    const collect = (chunk) => {
      if (output.length < 8_000) output += String(chunk).slice(0, 8_000 - output.length);
    };
    child.stdout.on("data", collect);
    child.stderr.on("data", collect);
    child.once("error", (error) => {
      if (settled) return;
      settled = true;
      clearTimeout(timeout);
      reject(error);
    });
    child.once("close", (code) => {
      if (settled) return;
      settled = true;
      clearTimeout(timeout);
      if (code !== 0) {
        reject(new Error(`FFmpeg executable exited with code ${code}`));
        return;
      }
      resolve(output);
    });
  });

const verifyExecutable = async (path) => {
  if (!(await isFile(path))) throw new Error("Downloaded FFmpeg executable is missing");
  const size = (await stat(path)).size;
  if (size < 512 * 1024) throw new Error("Downloaded FFmpeg executable is unexpectedly small");
  if (process.platform !== "win32") await chmod(path, 0o755);

  if (process.env.FRONTEND_FFMPEG_SKIP_VERIFY === "1") return;
  const output = await runExecutable(path, ["-version"]);
  if (!/ffmpeg version/i.test(output)) {
    throw new Error("Downloaded file did not identify itself as FFmpeg");
  }
};

const installFromLocalFile = async (sourcePath) => {
  const lowerName = basename(sourcePath).toLowerCase();
  if (lowerName.endsWith(".gz")) {
    await pipeline(
      createReadStream(sourcePath),
      createGunzip(),
      createWriteStream(temporaryExecutablePath, { flags: "wx" }),
    );
  } else {
    await copyFile(sourcePath, temporaryExecutablePath, constants.COPYFILE_EXCL);
  }
  await verifyExecutable(temporaryExecutablePath);
  await rename(temporaryExecutablePath, executablePath);
};

const localCandidates = () => {
  const configuredArchive = process.env.FRONTEND_FFMPEG_LOCAL_FILE?.trim();
  const platformAsset = `ffmpeg-${process.platform}-${process.arch}.gz`;
  return [
    configuredArchive,
    join(process.cwd(), "vendor", "ffmpeg", "downloads", executableName),
    join(process.cwd(), "vendor", "ffmpeg", "downloads", platformAsset),
    join(process.cwd(), executableName),
    join(process.cwd(), platformAsset),
  ].filter(Boolean);
};

const getDownloadSources = () => {
  const explicit = (process.env.FRONTEND_FFMPEG_DOWNLOAD_URLS || process.env.FRONTEND_FFMPEG_DOWNLOAD_URL || "")
    .split(",")
    .map((value) => value.trim())
    .filter(Boolean)
    .map((url) => ({ url, format: url.toLowerCase().includes(".gz") ? "gzip" : "raw" }));
  if (explicit.length) return explicit;

  const key = `${process.platform}-${process.arch}`;
  const packageInfo = packageByPlatform[key];
  const sources = [];
  if (packageInfo) {
    const packagePath = `%40ffmpeg-installer/${packageInfo.packageName}%40${packageInfo.version}/${packageInfo.fileName}`;
    sources.push(
      { url: `https://cdn.jsdelivr.net/npm/${packagePath}`, format: "raw" },
      { url: `https://fastly.jsdelivr.net/npm/${packagePath}`, format: "raw" },
      { url: `https://gcore.jsdelivr.net/npm/${packagePath}`, format: "raw" },
      {
        url: `https://unpkg.com/@ffmpeg-installer/${packageInfo.packageName}@${packageInfo.version}/${packageInfo.fileName}`,
        format: "raw",
      },
    );
  }

  sources.push({
    url: `https://github.com/eugeneware/ffmpeg-static/releases/download/${RELEASE_TAG}/ffmpeg-${process.platform}-${process.arch}.gz`,
    format: "gzip",
  });
  return sources;
};

const installDownloadedSource = async (source) => {
  await rm(temporaryDownloadPath, { force: true });
  await rm(temporaryExecutablePath, { force: true });
  await download(source.url, temporaryDownloadPath);

  if (source.format === "gzip") {
    await pipeline(
      createReadStream(temporaryDownloadPath),
      createGunzip(),
      createWriteStream(temporaryExecutablePath, { flags: "wx" }),
    );
  } else {
    await rename(temporaryDownloadPath, temporaryExecutablePath);
  }

  await verifyExecutable(temporaryExecutablePath);
  await rename(temporaryExecutablePath, executablePath);
  await rm(temporaryDownloadPath, { force: true });
};

const install = async () => {
  const configuredPath =
    process.env.FRONTEND_FFMPEG_PATH?.trim() || process.env.FFMPEG_PATH?.trim();
  if (configuredPath && (await isFile(configuredPath))) {
    await verifyExecutable(configuredPath);
    console.log(`[frontend-ffmpeg] Using configured FFmpeg at ${configuredPath}`);
    return;
  }

  if (!supportedPlatforms.has(process.platform) || !supportedArchitectures.has(process.arch)) {
    throw new Error(`Unsupported platform: ${process.platform}-${process.arch}`);
  }

  if (process.env.FRONTEND_FFMPEG_IGNORE_SYSTEM_PATH !== "1") {
    try {
      const systemOutput = await runExecutable("ffmpeg", ["-version"]);
      if (/ffmpeg version/i.test(systemOutput)) {
        console.log("[frontend-ffmpeg] Using FFmpeg available from the operating-system PATH");
        return;
      }
    } catch {
      // A system FFmpeg is optional; continue with the project-local installation.
    }
  }

  if (await isFile(executablePath)) {
    try {
      await verifyExecutable(executablePath);
      console.log(`[frontend-ffmpeg] Bundled FFmpeg is ready at ${executablePath}`);
      return;
    } catch (error) {
      console.warn(
        `[frontend-ffmpeg] Existing bundled binary is invalid and will be replaced: ${error instanceof Error ? error.message : String(error)}`,
      );
      await rm(executablePath, { force: true });
    }
  }

  await mkdir(installDirectory, { recursive: true });
  await Promise.all([
    rm(temporaryDownloadPath, { force: true }),
    rm(temporaryExecutablePath, { force: true }),
  ]);

  for (const candidate of localCandidates()) {
    if (!(await isFile(candidate))) continue;
    try {
      console.log(`[frontend-ffmpeg] Installing from local file ${candidate}...`);
      await installFromLocalFile(candidate);
      await writeFile(
        join(installDirectory, "installation.json"),
        `${JSON.stringify({ source: candidate, installedAt: new Date().toISOString() }, null, 2)}\n`,
      );
      console.log(`[frontend-ffmpeg] Installed FFmpeg at ${executablePath}`);
      return;
    } catch (error) {
      await rm(temporaryExecutablePath, { force: true });
      console.warn(
        `[frontend-ffmpeg] Local candidate failed: ${error instanceof Error ? error.message : String(error)}`,
      );
    }
  }

  const errors = [];
  for (const source of getDownloadSources()) {
    try {
      console.log(`[frontend-ffmpeg] Downloading from ${new URL(source.url).hostname}...`);
      await installDownloadedSource(source);
      await writeFile(
        join(installDirectory, "installation.json"),
        `${JSON.stringify(
          {
            source: source.url,
            release: source.url.includes("eugeneware/ffmpeg-static") ? RELEASE_TAG : undefined,
            installedAt: new Date().toISOString(),
          },
          null,
          2,
        )}\n`,
      );
      console.log(`[frontend-ffmpeg] Installed FFmpeg at ${executablePath}`);
      return;
    } catch (error) {
      await Promise.all([
        rm(temporaryDownloadPath, { force: true }),
        rm(temporaryExecutablePath, { force: true }),
      ]);
      const message = error instanceof Error ? error.message : String(error);
      errors.push(`${new URL(source.url).hostname}: ${message}`);
      console.warn(`[frontend-ffmpeg] Mirror failed: ${message}`);
    }
  }

  throw new Error(
    `All FFmpeg sources failed. ${errors.join(" | ")} You can copy ffmpeg${process.platform === "win32" ? ".exe" : ""} to ${executablePath} and run the command again.`,
  );
};

try {
  await install();
} catch (error) {
  await Promise.all([
    rm(temporaryDownloadPath, { force: true }),
    rm(temporaryExecutablePath, { force: true }),
  ]);
  fail("Automatic FFmpeg setup failed.", error);
}
