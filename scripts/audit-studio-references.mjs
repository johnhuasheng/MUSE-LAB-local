import { readFile, writeFile, stat } from "node:fs/promises";
import { createHash } from "node:crypto";
import { fileURLToPath } from "node:url";
import sharp from "sharp";
import { MAKEUP_STYLES } from "../lib/makeup-catalog.ts";
import { createBeautyAdvice } from "../lib/beauty-advice.ts";
const root = fileURLToPath(new URL("../", import.meta.url));
const batch = process.argv[2] || "streamlined-studio-generation";
if (!/^[a-z][a-z0-9-]+$/.test(batch)) throw new Error("Invalid batch directory");
const out = root + `assets/${batch}/qa/`;
const refs = [];
for (const style of MAKEUP_STYLES) {
  const path = root + "public" + style.image;
  const bytes = await readFile(path);
  const meta = await sharp(bytes).metadata();
  refs.push({ id: style.id, path: style.image, width: meta.width, height: meta.height, bytes: (await stat(path)).size, sha256: createHash("sha256").update(bytes).digest("hex") });
}
const samples = JSON.parse(await readFile(root + "lib/reference-complexions.json", "utf8"));
const audit = { date: new Date().toISOString(), styles: refs.length, uniqueFiles: new Set(refs.map(item => item.path)).size, uniqueHashes: new Set(refs.map(item => item.sha256)).size, decoded: refs.length, usablePhotoColourSamples: Object.values(samples).filter(item => item.usable).length, unknownColourSamples: Object.values(samples).filter(item => !item.usable).length, faceShapeAccuracyMeasured: false, references: refs };
await writeFile(out + "reference-assets.json", JSON.stringify(audit, null, 2));
// Synthetic authoring scenario only, NOT an actual user's face or an evaluation
// set for face classification. Real UI regenerates these with the user's inputs.
const metrics = { faceRatio: 1.2, lowerFace: .38, eyeSpacing: .22, eyeSpan: .2, noseWidth: .2, mouthWidth: .4, lipFullness: .1, jawRatio: .75, midfaceSpaceRatio: .125 };
const manifest = JSON.parse(await readFile(root + `assets/${batch}/prompts.json`, "utf8"));
const ids = manifest.specs.map(item => item.id);
if (!ids.length || ids.some(id => !MAKEUP_STYLES.some(style => style.id === id))) throw new Error("Batch references must exist in the catalog");
const steps = { scenario: "Synthetic rule fixture; not user measurements or suitability validation", styles: ids.map(id => {
  const style = MAKEUP_STYLES.find(item => item.id === id);
  const advice = createBeautyAdvice(metrics, style, "starter", "round", "full", true, {});
  return { id, name: style.name, topics: advice.topics.map(topic => ({ id: topic.id, practice: topic.practice, tutorialSearch: topic.tutorialSearch })) };
}) };
await writeFile(out + "detailed-steps.json", JSON.stringify(steps, null, 2));
console.log(JSON.stringify({ styles: audit.styles, decoded: audit.decoded, uniqueHashes: audit.uniqueHashes, usable: audit.usablePhotoColourSamples, unknown: audit.unknownColourSamples }));
