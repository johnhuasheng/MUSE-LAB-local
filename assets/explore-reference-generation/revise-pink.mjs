// Mechanical export of a builtin image-model revision, not cosmetic painting.
import { copyFile, access, mkdir } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import path from "node:path";
import sharp from "sharp";
const here = path.dirname(fileURLToPath(import.meta.url));
const source = "C:/Users/HJK/.codex/generated_images/01a0eaec-4dd0-7631-ad82-8ec2cc4bcfc9/exec-6d124f7e-c7f8-470b-b691-db95b08965de.png";
const original = path.join(here, "originals/pink-graphic.png");
const previous = path.join(here, "attempts/pink-graphic-initial.png");
await access(source);
try { await access(previous); throw new Error("Revision already exported; refusing to repeat"); } catch (error) { if (error.code !== "ENOENT") throw error; }
const data = await sharp(source).metadata();
if (data.width !== 1024 || data.height !== 1536) throw new Error("Unexpected image dimensions");
await mkdir(path.dirname(previous), { recursive: true });
await copyFile(original, previous);
await copyFile(source, original);
await sharp(source).webp({ quality: 92, effort: 6 }).toFile(path.resolve(here, "../../public/references/pink-graphic.webp"));
console.log(JSON.stringify({ exported: "pink-graphic", dimensions: [data.width, data.height], originalAttemptPreserved: previous }));
