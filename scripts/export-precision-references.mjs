import { readFile, copyFile, mkdir, access } from "node:fs/promises";
import { constants } from "node:fs";
import { fileURLToPath } from "node:url";
import sharp from "sharp";
const batch = process.argv[2] || "precision-reference-generation";
if (!["precision-reference-generation", "tutorial-depth-generation", "eastasia-reference-generation", "eastasia-expanded-generation"].includes(batch)) throw new Error("Unsupported reference batch");
const base = new URL(`../assets/${batch}/`, import.meta.url);
const manifest = JSON.parse(await readFile(new URL("prompts.json", base), "utf8"));
if (manifest.userPhotosUsed !== false || !manifest.fictionalAdultsOnly) throw new Error("Fictional adult references only");
await mkdir(new URL("originals/", base), { recursive: true });
await mkdir(new URL("attempts/", base), { recursive: true });
for (const item of manifest.styles) {
  if (!/^[a-z][a-z0-9-]+$/.test(item.id)) throw new Error("Invalid ID");
  const target = new URL(`../public/references/${item.id}.webp`, import.meta.url);
  let exists = false; try { await access(target); exists = true; } catch {}
  if (exists) throw new Error("Refusing to overwrite existing reference");
  for (const [index, attempt] of (item.attempts || []).entries()) await copyFile(attempt.generatedPath, new URL(`attempts/${item.id}-${index + 1}.png`, base), constants.COPYFILE_EXCL);
  const raw = new URL(`originals/${item.id}.png`, base);
  await copyFile(item.generatedPath, raw, constants.COPYFILE_EXCL);
  const meta = await sharp(fileURLToPath(raw)).metadata();
  if (meta.width !== 1024 || meta.height !== 1536) throw new Error(`Unexpected dimensions ${item.id}`);
  await sharp(fileURLToPath(raw)).webp({ quality: 92 }).toFile(fileURLToPath(target));
  console.log(`${item.id}: original PNG, rejected attempts and full-size WebP preserved`);
}
