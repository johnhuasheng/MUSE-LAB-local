// Deterministic export of the same recipes consumed by the webpage, not image editing.
import { mkdir, writeFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { TREND_RECIPES, TREND_SOURCES, makeupExecutionDetails } from "../../lib/makeup-trends.ts";
import { HAIR_PRESETS } from "../../lib/look-details.ts";

const directory = new URL("./", import.meta.url);
await mkdir(directory, { recursive: true });
const styles = TREND_RECIPES.map((recipe) => {
  const prompt = [
    "Use case: photorealistic-natural. Asset: one original MUSE LAB makeup-and-hair reference photograph. Generate ONE fictional adult woman aged 25–38, never a celebrity or a real user. Portrait vertical 2:3, 1024x1536. Neutral light-grey studio background, soft neutral daylight, correct white balance, realistic pores and individual hair strands. Head and upper-chest crop, crown entirely visible with small top margin; face large and near-frontal with a slight turn of at most 10 degrees so tied hair can show; both eyes open and lips visible. Plain ivory crew-neck top, no accessories. Cosmetics are visibly applied, not a bare-face stock portrait. NO collage, captions, watermark, text or tutorial diagram. Do not copy a real person. Make local cosmetic colors and requested hair actually visible. Natural dark hair, skin remains naturally colored under neutral light.",
    `Fictional subject (not an instruction for future user edits): ${recipe.subject}.`,
    `Style: ${recipe.name} / ${recipe.english}. ${recipe.description}`,
    "Exact applied makeup:",
    ...recipe.targets.map((target, index) => `${["Eyes", "Brows", "Blush and contour", "Lips"][index]}: ${target}`),
    ...makeupExecutionDetails({ ...recipe, detail: recipe.detail }),
    "Hairstyle — actually render every part, not merely suggest:",
    ...HAIR_PRESETS[recipe.hair].details.map((detail, index) => `${index + 1}. ${detail}`),
    "Before output, check all requested eye color/layering, cheek color, lip color and finish, plus hair structure. Do not default to bronze eyes, nude pink lips and straight hair. Skin/body are not whitened, darkened or reshaped to simulate cosmetic changes. No color cast in the background.",
  ].join("\n");
  return { id: recipe.id, name: recipe.name, sources: recipe.sources, prompt };
});
await writeFile(new URL("prompts.json", directory), JSON.stringify({ created: "2026-09-30", tool: "built-in imagegen", rights: "Original AI-generated fictional adult reference portraits; not scraped creator photographs or user-photo edits.", sources: TREND_SOURCES, styles }, null, 2) + "\n", { flag: "wx" });
console.log(JSON.stringify({ count: styles.length, path: fileURLToPath(new URL("prompts.json", directory)) }));
