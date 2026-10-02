import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';
import { CREATOR_REFERENCES } from '../lib/creator-references.ts';
import { tutorialComparisonFor } from '../lib/tutorial-comparisons.ts';

const batch = new URL('../assets/tutorial-comparison-expansion/', import.meta.url);
const output = new URL('../public/tutorial-comparisons/', import.meta.url);
const manifest = JSON.parse(await readFile(new URL('prompts.json', batch), 'utf8'));
const selected = manifest.filter(item => item.selected);
assert.equal(selected.length, CREATOR_REFERENCES.length);
assert.equal(new Set(selected.map(item => item.id)).size, selected.length);
await mkdir(output, { recursive: true });
await mkdir(new URL('qa/', batch), { recursive: true });
const report = { checkedAt: new Date().toISOString(), origin: 'ai-illustration', userPhotosUsed: false, creatorMediaUsed: false, assets: [] };
for (const reference of CREATOR_REFERENCES) {
  const spec = selected.find(item => item.id === reference.id);
  const comparison = tutorialComparisonFor(reference);
  assert.ok(spec && comparison, `Missing exact binding: ${reference.id}`);
  assert.ok(spec.fictionalAdults && /^[a-z][a-z0-9-]+\.png$/.test(spec.file));
  const raw = new URL(`originals/${spec.file}`, batch);
  const sourceBytes = await readFile(raw);
  const meta = await sharp(sourceBytes).metadata();
  assert.equal(meta.width, 1536);
  assert.equal(meta.height, 1024);
  // Format/size conversion only. No crop, retouch, darkening or alteration of the illustrations.
  const target = new URL(`${reference.id}.webp`, output);
  await sharp(sourceBytes).resize({ width: 1200, withoutEnlargement: true }).webp({ quality: 86 }).toFile(fileURLToPath(target));
  const bytes = await readFile(target);
  const decoded = await sharp(bytes).metadata();
  assert.equal(decoded.width, 1200);
  assert.equal(decoded.height, 800);
  report.assets.push({ id: reference.id, sourceUrl: reference.url, src: comparison.src, selectedOriginal: spec.file,
    width: decoded.width, height: decoded.height, sourceBytes: sourceBytes.length, webBytes: bytes.length,
    sha256: createHash('sha256').update(bytes).digest('hex') });
}
assert.equal(new Set(report.assets.map(item => item.sha256)).size, selected.length);
report.sourceBytes = report.assets.reduce((sum, item) => sum + item.sourceBytes, 0);
report.webBytes = report.assets.reduce((sum, item) => sum + item.webBytes, 0);
await writeFile(new URL('qa/image-assets.json', batch), JSON.stringify(report, null, 2));
console.log(JSON.stringify({ assets: report.assets.length, dimensions: '1200x800', sourceBytes: report.sourceBytes, webBytes: report.webBytes, originalPNGsPreserved: true }));
