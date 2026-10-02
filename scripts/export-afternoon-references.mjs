import { readFile, copyFile, mkdir, access } from "node:fs/promises";
import { constants } from "node:fs";
import { fileURLToPath } from "node:url";
import sharp from "sharp";
const base = new URL("../assets/afternoon-reference-generation/", import.meta.url);
const manifest = JSON.parse(await readFile(new URL("prompts.json", base), "utf8"));
if (manifest.userPhotosUsed !== false) throw new Error("Only fictional adult references are authorised");
await mkdir(new URL("originals/", base), { recursive: true });
for (const item of manifest.styles) {
  if (!/^[a-z][a-z0-9-]+$/.test(item.id)) throw new Error("Invalid asset ID");
  const target = new URL(`../public/references/${item.id}.webp`, import.meta.url);
  let exists = false; try { await access(target); exists = true; } catch {}
  if (exists) throw new Error(`Refusing to overwrite ${fileURLToPath(target)}`);
  const raw = new URL(`originals/${item.id}.png`, base);
  await copyFile(item.generatedPath, raw, constants.COPYFILE_EXCL);
  const meta = await sharp(fileURLToPath(raw)).metadata();
  if (meta.width !== 1024 || meta.height !== 1536) throw new Error(`Unexpected dimensions ${item.id}`);
  await sharp(fileURLToPath(raw)).webp({ quality: 92 }).toFile(fileURLToPath(target));
  console.log(`${item.id}: original PNG preserved, full-size WebP exported`);
}
