// Mechanical image export only; no visual edits or image-model calls here.
import assert from "node:assert/strict";
import { copyFile, mkdir, access, readFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import sharp from "sharp";

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, "../..");
const { styles } = JSON.parse(await readFile(path.join(here, "2026-09-30-files.json"), "utf8"));
await mkdir(path.join(here, "originals"), { recursive: true });
await mkdir(path.join(root, "public/references"), { recursive: true });
for (const { id, source } of styles) {
  assert.match(id, /^[a-z]+(?:-[a-z]+)*$/);
  const original = path.join(here, "originals", id + ".png");
  const web = path.join(root, "public/references", id + ".webp");
  // Do not overwrite an existing deliverable, especially the original eight.
  for (const output of [original, web]) {
    try { await access(output); throw new Error("Already exists: " + output); }
    catch (error) { if (error.code !== "ENOENT") throw error; }
  }
  await copyFile(source, original);
  const metadata = await sharp(original).metadata();
  assert.ok(metadata.width >= 768 && metadata.height >= 1024, id);
  const result = await sharp(original).webp({ quality: 92, effort: 6 }).toFile(web);
  console.log(JSON.stringify({ id, width: result.width, height: result.height, bytes: result.size }));
}
