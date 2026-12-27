import { readFile, mkdir, copyFile, writeFile } from 'node:fs/promises';
import { constants } from 'node:fs';
import sharp from 'sharp';
const base = new URL('../assets/matching-library-expansion/', import.meta.url);
const manifest = JSON.parse(await readFile(new URL('prompts.json', base), 'utf8'));
if (manifest.userPhotosUsed !== false || !manifest.fictionalAdultsOnly) throw new Error('Fictional adults only');
await mkdir(new URL('originals/', base), { recursive: true });
for (const item of manifest.specs) {
  if (!/^[a-z][a-z0-9-]+$/.test(item.id)) throw new Error('Invalid ID');
  const original = new URL(`originals/${item.id}.png`, base);
  await copyFile(item.generatedPath, original, constants.COPYFILE_EXCL);
  const meta = await sharp(await readFile(original)).metadata();
  if (meta.width < 512 || meta.height < 768) throw new Error('Reference too small');
  await writeFile(new URL(`../public/references/${item.id}.webp`, import.meta.url), await sharp(await readFile(original)).webp({ quality: 92 }).toBuffer(), { flag: 'wx' });
  console.log(`${item.id}: ${meta.width}x${meta.height}, original preserved, WebP exported`);
}
