import { mkdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import sharp from 'sharp';
import { MAKEUP_STYLES } from '../lib/makeup-catalog.ts';
const root = process.cwd();
const out = path.join(root, 'assets/creator-workspace-redesign/qa');
await mkdir(out, { recursive: true });
const samples = JSON.parse(await readFile(path.join(root, 'lib/reference-complexions.json'), 'utf8'));
const escape = value => String(value).replaceAll('&', '&amp;').replaceAll('<', '&lt;');
for (let start = 0; start < MAKEUP_STYLES.length; start += 32) {
  const chunk = MAKEUP_STYLES.slice(start, start + 32);
  const layers = [];
  for (const [i, item] of chunk.entries()) {
    const left = (i % 8) * 170, top = Math.floor(i / 8) * 245;
    layers.push({ input: await sharp(path.join(root, 'public', item.image)).resize(168, 200, { fit: 'cover' }).toBuffer(), left, top });
    const text = `<svg width="170" height="45"><rect width="170" height="45" fill="white"/><text x="3" y="13" font-family="Arial" font-size="9">${escape(item.id)}</text><text x="3" y="30" font-family="Arial" font-size="11">L* ${samples[item.id]?.lightness?.toFixed(1) ?? '?'} / ${samples[item.id]?.usable ? 'usable' : 'unknown'}</text></svg>`;
    layers.push({ input: Buffer.from(text), left, top: top + 200 });
  }
  const file = path.join(out, `references-${start + 1}-${start + chunk.length}.jpg`);
  await sharp({ create: { width: 1360, height: Math.ceil(chunk.length / 8) * 245, channels: 3, background: '#fff' } }).composite(layers).jpeg({ quality: 90 }).toFile(file);
  process.stdout.write(`${file}\n`);
}
await writeFile(path.join(out, 'reference-index.json'), JSON.stringify(MAKEUP_STYLES.map(style => ({id: style.id, name: style.name, preview: style.preview, intensity: style.intensity, hair: style.hairPreset, lightness: samples[style.id]?.lightness, usable: samples[style.id]?.usable})), null, 2));
