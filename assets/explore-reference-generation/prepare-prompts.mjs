import { mkdir, writeFile } from "node:fs/promises";
import { EXPLORE_RECIPES } from "../../lib/makeup-explore.ts";
import { TREND_SOURCES, makeupExecutionDetails } from "../../lib/makeup-trends.ts";
import { HAIR_PRESETS } from "../../lib/look-details.ts";
const directory = new URL("./", import.meta.url);
await mkdir(directory, { recursive: true });
const styles = EXPLORE_RECIPES.map(recipe => ({
  id: recipe.id, name: recipe.name, sources: recipe.sources,
  prompt: [
    "Use case: photorealistic-natural. One original fictional adult makeup-and-hairstyle reference photo for MUSE LAB. Generate ONE person, never a celebrity, not a real user's photo. Vertical 2:3 portrait, 1024x1536. Near frontal (at most 10-degree turn), both open eyes clearly visible; entire crown and hairstyle with small margin, head to upper-chest framing. Plain ivory crew-neck top, no accessories or costume. Plain light-gray background, soft neutral daylight, neutral white balance. Realistic pores and individual hair strands, not plastic beauty smoothing. NO collage, text, diagram, logos or watermark. This is an actual applied cosmetic look, not a bare-face stock portrait. Clearly show its distinctive eye/blush/lip colors and requested hair structure. Do not change the skin's natural color to simulate makeup.",
    `Subject diversity (fictional person only, not future user edit instruction): ${recipe.subject}.`,
    `LOOK: ${recipe.name} / ${recipe.english}. ${recipe.description}`,
    ...recipe.targets.map((target, i) => `${["EYES", "BROWS", "CHEEKS / COSMETIC CONTOUR", "LIPS"][i]}: ${target}`),
    ...makeupExecutionDetails({ ...recipe, detail: recipe.detail }),
    "HAIR: Render this actual hairstyle visibly, do not just keep straight loose hair:",
    ...HAIR_PRESETS[recipe.hair].details,
    "Acceptance: all four makeup regions, requested finish and hairstyle must be present. Do not substitute a generic copper eye, pink cheek and nude-pink lip. No full-image tint, no skin whitening/darkening, no artificially enlarged eyes. A single finished photorealistic person portrait.",
  ].join("\n"),
}));
await writeFile(new URL("prompts.json", directory), JSON.stringify({ created: "2026-09-30", batch: "explore-40", tool: "built-in imagegen", rights: "Original AI-generated fictional adult portraits; no downloaded creator photographs and no user-photo cloud edits.", sources: TREND_SOURCES, styles }, null, 2) + "\n", { flag: "wx" });
console.log(JSON.stringify({ count: styles.length, path: new URL("prompts.json", directory).pathname }));
