import { readFile, copyFile, mkdir } from "node:fs/promises";
import { constants } from "node:fs";
import { fileURLToPath } from "node:url";
import sharp from "sharp";
const batch = process.argv[2] || "streamlined-studio-generation";
if (!/^[a-z][a-z0-9-]+$/.test(batch)) throw new Error("Invalid batch directory");
const base = new URL(`../assets/${batch}/`, import.meta.url);
const manifest = JSON.parse(await readFile(new URL("prompts.json", base), "utf8"));
if (manifest.userPhotosUsed !== false || !manifest.fictionalAdultsOnly) throw new Error("Fictional adult references only");
await mkdir(new URL("originals/", base), { recursive: true });
for (const item of manifest.specs) {
  if (!/^[a-z][a-z0-9-]+$/.test(item.id)) throw new Error("Invalid reference ID");
  const raw = new URL(`originals/${item.id}.png`, base);
  const target = new URL(`../public/references/${item.id}.webp`, import.meta.url);
  await copyFile(item.generatedPath, raw, constants.COPYFILE_EXCL);
  const meta = await sharp(fileURLToPath(raw)).metadata();
  if (meta.width !== 1024 || meta.height !== 1536) throw new Error("Unexpected dimensions");
  // wx prevents accidental overwriting of an existing public reference.
  const { writeFile } = await import("node:fs/promises");
  await writeFile(target, await sharp(fileURLToPath(raw)).webp({ quality: 92 }).toBuffer(), { flag: "wx" });
  console.log(`${item.id}: original preserved, WebP exported`);
}
