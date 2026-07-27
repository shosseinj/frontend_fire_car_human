import { promises as fs } from "node:fs";
import path from "node:path";

const root = process.cwd();
const sourceRoot = path.join(root, "src", "app");
const codeExtensions = new Set([".ts", ".tsx", ".js", ".jsx"]);

async function walk(directory) {
  const entries = await fs.readdir(directory, { withFileTypes: true });
  const files = [];
  for (const entry of entries) {
    if (["node_modules", ".next", ".git"].includes(entry.name)) continue;
    const target = path.join(directory, entry.name);
    if (entry.isDirectory()) files.push(...await walk(target));
    else files.push(target);
  }
  return files;
}

const allFiles = await walk(root);
const codeFiles = allFiles.filter((file) => codeExtensions.has(path.extname(file)));
const appCodeFiles = codeFiles.filter((file) => file.startsWith(sourceRoot));
let codeBytes = 0;
let appCodeBytes = 0;
let useClientFiles = 0;
let dynamicImports = 0;
let authFetchCalls = 0;
let useEffectCalls = 0;
let gridUsages = 0;
let getRowIdUsages = 0;
let imgTags = 0;

for (const file of codeFiles) {
  const text = await fs.readFile(file, "utf8");
  const bytes = Buffer.byteLength(text);
  codeBytes += bytes;
  if (file.startsWith(sourceRoot)) appCodeBytes += bytes;
  if (/^[\s\r\n]*["']use client["'];/m.test(text)) useClientFiles += 1;
  dynamicImports += (text.match(/\bimport\s*\(/g) ?? []).length;
  authFetchCalls += (text.match(/\bauthFetch\s*\(/g) ?? []).length;
  useEffectCalls += (text.match(/\buseEffect\s*\(/g) ?? []).length;
  gridUsages += (text.match(/<AGGridTable\b/g) ?? []).length;
  getRowIdUsages += (text.match(/\bgetRowId\s*=/g) ?? []).length;
  imgTags += (text.match(/<img\b/g) ?? []).length;
}

const largestCodeFiles = await Promise.all(appCodeFiles.map(async (file) => ({
  file: path.relative(root, file).replaceAll(path.sep, "/"),
  bytes: (await fs.stat(file)).size,
})));
largestCodeFiles.sort((left, right) => right.bytes - left.bytes);

const result = {
  generatedAt: new Date().toISOString(),
  node: process.version,
  filesTotal: allFiles.length,
  codeFiles: codeFiles.length,
  codeBytes,
  appCodeBytes,
  useClientFiles,
  dynamicImports,
  authFetchCalls,
  useEffectCalls,
  agGridTableUsages: gridUsages,
  getRowIdUsages,
  imgTags,
  largestAppCodeFiles: largestCodeFiles.slice(0, 15),
};

console.log(JSON.stringify(result, null, 2));
