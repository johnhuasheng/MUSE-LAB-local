import { readFile, copyFile, mkdir, access } from "node:fs/promises";
import { constants } from "node:fs";
import { fileURLToPath } from "node:url";
import sharp from "sharp";
const base = new URL("../assets/noon-reference-generation/", import.meta.url);
const manifestName = process.argv[2] || "prompts.json";
if (!["prompts.json", "second-prompts.json", "third-prompts.json"].includes(manifestName)) throw new Error("Unknown reference manifest");
const manifest = JSON.parse(await readFile(new URL(manifestName, base), "utf8"));
if (manifest.userPhotosUsed !== false) throw new Error("Only fictional reference generation is authorised here");
await mkdir(new URL("originals/", base), { recursive: true });
await mkdir(new URL("attempts/", base), { recursive: true });
for (const style of manifest.styles) {
  if (!/^[a-z][a-z0-9-]+$/.test(style.id)) throw new Error("Invalid asset id");
  const original = new URL(`originals/${style.id}.png`, base);
  const exported = new URL(`../public/references/${style.id}.webp`, import.meta.url);
  let exists = false; try { await access(exported); exists = true; } catch {}
  if (exists) throw new Error(`Refusing to overwrite ${fileURLToPath(exported)}`);
  await copyFile(style.generatedPath, original, constants.COPYFILE_EXCL);
  const metadata = await sharp(fileURLToPath(original)).metadata();
  if (metadata.width !== 1024 || metadata.height !== 1536) throw new Error(`Unexpected reference size for ${style.id}`);
  await sharp(fileURLToPath(original)).webp({ quality: 92 }).toFile(fileURLToPath(exported));
  console.log(`${style.id}: full PNG preserved; WebP ${metadata.width}x${metadata.height}`);
}
if (manifest.cherryInitial) await copyFile(manifest.cherryInitial, new URL("attempts/cherry-halo-gloss-initial.png", base), constants.COPYFILE_EXCL);
for (const attempt of manifest.attempts || []) {
  if (!/^[a-z0-9-]+\.png$/.test(attempt.fileName)) throw new Error("Invalid attempt filename");
  await copyFile(attempt.generatedPath, new URL(`attempts/${attempt.fileName}`, base), constants.COPYFILE_EXCL);
}
