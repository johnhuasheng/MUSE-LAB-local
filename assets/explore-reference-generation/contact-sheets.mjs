// QA contact sheets only. Original reference photos are never modified.
import { mkdir, readFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import sharp from "sharp";
const directory = new URL("./", import.meta.url);
const { styles } = JSON.parse(await readFile(new URL("prompts.json", directory), "utf8"));
await mkdir(new URL("qa/", directory), { recursive: true });
for (let page = 0; page < 2; page++) {
  const layers = [];
  for (const [i, row] of styles.slice(page * 20, page * 20 + 20).entries()) {
    const left = (i % 5) * 360; const top = Math.floor(i / 5) * 576;
    layers.push({ input: await sharp(fileURLToPath(new URL(`originals/${row.id}.png`, directory))).resize(360, 540).toBuffer(), left, top });
    layers.push({ input: Buffer.from(`<svg width="360" height="36"><rect width="360" height="36" fill="#fff"/><text x="10" y="24" font-family="Arial" font-size="16">${row.id}</text></svg>`), left, top: top + 540 });
  }
  await sharp({ create: { width: 1800, height: 2304, channels: 3, background: "#fff" } }).composite(layers).png().toFile(fileURLToPath(new URL(`qa/contact-${page + 1}.png`, directory)));
}
