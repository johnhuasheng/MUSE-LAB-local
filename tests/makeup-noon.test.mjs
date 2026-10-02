import assert from "node:assert/strict";
import test from "node:test";
import { readFile } from "node:fs/promises";
import { registerHooks } from "node:module";
import sharp from "sharp";
import { NOON_RECIPES, createNoonReferencePrompt } from "../lib/makeup-noon.ts";
import { NOON_SECOND_RECIPES } from "../lib/makeup-noon-second.ts";
import { NOON_THIRD_RECIPES } from "../lib/makeup-noon-third.ts";
import { MAKEUP_STYLES, DEFAULT_PREFERENCES, filterMakeupCatalog } from "../lib/makeup-catalog.ts";
import { makeupTutorialTargets } from "../lib/makeup-tutorial-targets.ts";
import { HAIR_PRESETS } from "../lib/look-details.ts";
registerHooks({ resolve(specifier, context, nextResolve) {
  if (specifier.startsWith("./") && context.parentURL?.includes("/lib/") && !/\.[a-z]+$/i.test(specifier)) return nextResolve(`${specifier}.ts`, context);
  return nextResolve(specifier, context);
} });
const { createChatGPTMakeupPlan } = await import("../lib/chatgpt-makeup-plan.ts");
const noonRecipes = [...NOON_RECIPES, ...NOON_SECOND_RECIPES, ...NOON_THIRD_RECIPES];
test("午间十款独立新技法绑定专属照片、配方、发型和检索范围", () => {
  assert.equal(NOON_RECIPES.length, 4);
  assert.equal(NOON_SECOND_RECIPES.length, 4);
  assert.equal(NOON_THIRD_RECIPES.length, 2);
  const filtered = filterMakeupCatalog(MAKEUP_STYLES, "", "all", "noon", "recommended");
  assert.deepEqual(filtered.map(style => style.id), noonRecipes.map(style => style.id));
  for (const recipe of noonRecipes) {
    const style = MAKEUP_STYLES.find(style => style.id === recipe.id);
    assert.deepEqual(style.visualTargets, recipe.targets);
    assert.equal(style.hairPreset, recipe.hair); assert.equal(style.collection, "noon");
    assert.ok(makeupTutorialTargets(style.id)); assert.deepEqual(style.sources, []);
  }
});
test("原创参考生成和本人编辑使用同源区域与发型指令，不泄漏虚构模特身份", async () => {
  const manifests = await Promise.all(["prompts.json", "second-prompts.json", "third-prompts.json"].map(async file => JSON.parse(await readFile(new URL(`../assets/noon-reference-generation/${file}`, import.meta.url), "utf8"))));
  assert.ok(manifests.every(manifest => manifest.userPhotosUsed === false));
  const generatedStyles = manifests.flatMap(manifest => manifest.styles);
  for (const recipe of noonRecipes) {
    const style = MAKEUP_STYLES.find(style => style.id === recipe.id);
    const plan = createChatGPTMakeupPlan({ style, preferences: DEFAULT_PREFERENCES, includeHair: true, hairReference: true, hairDirection: "本款参考" });
    const generatedPrompt = createNoonReferencePrompt(recipe);
    assert.equal(generatedStyles.find(item => item.id === recipe.id).prompt, generatedPrompt);
    for (const target of [...recipe.targets, ...HAIR_PRESETS[recipe.hair].details]) {
      assert.ok(generatedPrompt.includes(target), recipe.id); assert.ok(plan.prompt.includes(target), recipe.id);
    }
    assert.ok(!plan.prompt.includes(recipe.subject));
    assert.equal(plan.reference.fileName, recipe.id + ".webp");
  }
});
test("午间原图完整保留与导出，区域纠正前的版本可恢复", async () => {
  for (const recipe of noonRecipes) {
    const raw = await sharp(await readFile(new URL(`../assets/noon-reference-generation/originals/${recipe.id}.png`, import.meta.url))).metadata();
    const web = await sharp(await readFile(new URL(`../public/references/${recipe.id}.webp`, import.meta.url))).metadata();
    assert.equal(raw.width, 1024); assert.equal(raw.height, 1536);
    assert.equal(web.width, raw.width); assert.equal(web.height, raw.height);
  }
  assert.ok((await readFile(new URL("../assets/noon-reference-generation/attempts/cherry-halo-gloss-initial.png", import.meta.url))).length > 100000);
  const second = JSON.parse(await readFile(new URL("../assets/noon-reference-generation/second-prompts.json", import.meta.url), "utf8"));
  assert.equal(second.attempts.length, 4);
  for (const attempt of second.attempts) {
    assert.ok((await readFile(new URL(`../assets/noon-reference-generation/attempts/${attempt.fileName}`, import.meta.url))).length > 100000);
  }
  const third = JSON.parse(await readFile(new URL("../assets/noon-reference-generation/third-prompts.json", import.meta.url), "utf8"));
  assert.equal(third.attempts.length, 2);
  for (const attempt of third.attempts) assert.ok((await readFile(new URL(`../assets/noon-reference-generation/attempts/${attempt.fileName}`, import.meta.url))).length > 100000);
});
