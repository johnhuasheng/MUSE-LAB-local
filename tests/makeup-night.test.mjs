import assert from "node:assert/strict";
import test from "node:test";
import { readFile } from "node:fs/promises";
import { registerHooks } from "node:module";
import sharp from "sharp";
import { NIGHT_RECIPES } from "../lib/makeup-night.ts";
import { MAKEUP_STYLES, DEFAULT_PREFERENCES, filterMakeupCatalog, rankMakeupStyles } from "../lib/makeup-catalog.ts";
import { HAIR_PRESETS } from "../lib/look-details.ts";
import { HAIR_LAYOUTS, personalHairFit } from "../lib/hair-placement-fit.ts";
import { createPersonalizedMakeup } from "../lib/personalized-makeup.ts";
import { createTutorialSearchPlans, validTutorialPlan } from "../lib/tutorial-plan.ts";
import { rankTutorialVideos } from "../lib/video-relevance.ts";
registerHooks({ resolve(specifier, context, nextResolve) {
  if (specifier.startsWith("./") && context.parentURL?.includes("/lib/") && !/\.[a-z]+$/i.test(specifier)) return nextResolve(`${specifier}.ts`, context);
  return nextResolve(specifier, context);
} });
const { createChatGPTMakeupPlan } = await import("../lib/chatgpt-makeup-plan.ts");
const metrics = { faceRatio: 1.2, jawRatio: .74, eyeGapToEyeWidth: 1.3, eyeSpacing: .25, eyeSpan: .2, lowerFace: .38, mouthWidth: .38, mouthOpenRatio: .05, noseWidth: .2, lipFullness: .15 };
const style = id => MAKEUP_STYLES.find(item => item.id === id);
const videos = titles => titles.map((title, index) => ({ title, author: "Synthetic unit fixture", url: `https://www.bilibili.com/video/BV123456789${index}` }));

test("新增四款都有独立原创参考、实际生成指令和四区域配方，失败尝试保留而不进图库", async () => {
  const manifest = JSON.parse(await readFile(new URL("../assets/night-reference-generation/prompts.json", import.meta.url), "utf8"));
  assert.equal(manifest.userPhotosUsed, false); assert.equal(manifest.fictionalAdultsOnly, true);
  assert.equal(NIGHT_RECIPES.length, 4); assert.ok(MAKEUP_STYLES.length >= 104);
  assert.deepEqual(filterMakeupCatalog(MAKEUP_STYLES, "", "all", "night", "recommended").map(item => item.id), NIGHT_RECIPES.map(item => item.id));
  for (const recipe of NIGHT_RECIPES) {
    const item = style(recipe.id), saved = manifest.styles.find(entry => entry.id === recipe.id);
    assert.deepEqual(item.visualTargets, recipe.targets); assert.equal(item.hairPreset, recipe.hair);
    assert.ok(saved.prompt && saved.generatedPath); assert.ok(!saved.referencedImagePaths?.some(path => path.includes("Desktop/2571")));
    for (const [folder, extension] of [["assets/night-reference-generation/originals", "png"], ["public/references", "webp"]]) {
      const meta = await sharp(await readFile(new URL(`../${folder}/${recipe.id}.${extension}`, import.meta.url))).metadata();
      assert.equal(meta.width, 1024); assert.equal(meta.height, 1536);
    }
    for (const [index] of (saved.attempts || []).entries()) assert.ok((await readFile(new URL(`../assets/night-reference-generation/attempts/${recipe.id}-${index + 1}.png`, import.meta.url))).length > 100000);
    assert.ok(createTutorialSearchPlans(item, "round").every(validTutorialPlan));
  }
});

test("14种实际发型都有结构约束，七类布局和本人面颊只调整重心，不把短发、扎发或紧卷替换", () => {
  assert.deepEqual(Object.keys(HAIR_LAYOUTS).sort(), Object.keys(HAIR_PRESETS).sort());
  for (const id of Object.keys(HAIR_PRESETS)) for (const shape of [null, "round", "square", "oval", "long", "heart", "diamond", "pear"]) for (const fullness of ["unspecified", "full", "balanced", "lean"]) {
    const fit = personalHairFit({ hairPreset: id }, shape, fullness);
    assert.equal(fit.presetId, id); assert.ok(fit.notes[0].includes(HAIR_LAYOUTS[id].keep));
    if (!shape) { assert.equal(fit.ruleBonus, 0); assert.match(fit.notes.join(" "), /不套用圆形/); }
    if (fullness === "lean") assert.match(fit.notes.join(" "), /不改成全披大卷/);
    if (fullness === "full") assert.match(fit.notes.join(" "), /不缩小真实面颊体积/);
  }
  assert.equal(personalHairFit({ hairPreset: "toString" }).presetId, "natural-layers");
  assert.match(personalHairFit({ hairPreset: "high-pony" }, "long").notes.join(" "), /不因轮廓建议改成低马尾/);
  assert.match(personalHairFit({ hairPreset: "air-bob" }, "square").notes.join(" "), /保持原短发长度/);
});

test("发型重心参与小权重可解释排序，未知轮廓不加分，规则总分可审计", () => {
  for (const shape of [null, "round", "long", "heart", "diamond", "square", "pear"]) {
    const ranked = rankMakeupStyles(metrics, DEFAULT_PREFERENCES, MAKEUP_STYLES, shape, "lean");
    for (const item of ranked) {
      assert.ok(Math.abs(item.ruleScore - item.contributions.reduce((sum, part) => sum + part.value, 0)) < 1e-9);
      assert.equal(item.contributions.find(part => part.label === "本款发型重心调整").value, item.hairFit.ruleBonus);
      if (!shape) assert.equal(item.hairFit.ruleBonus, 0);
    }
  }
  assert.ok(personalHairFit({ hairPreset: "side-volume" }, "long").ruleBonus > personalHairFit({ hairPreset: "high-pony" }, "long").ruleBonus);
});

test("推荐、本人方案与最终妆发指令共用当前款发型布局；只换妆和自选参考不越权改发", () => {
  for (const recipe of NIGHT_RECIPES) for (const shape of ["round", "long", "diamond"]) {
    const item = style(recipe.id), personal = createPersonalizedMakeup(item, metrics, shape, "lean");
    const plan = createChatGPTMakeupPlan({ style: item, preferences: DEFAULT_PREFERENCES, includeHair: true, hairReference: true, hairDirection: "本款参考", faceShape: shape, fullness: "lean", placementSteps: personal.steps });
    for (const text of [...recipe.targets, ...HAIR_PRESETS[recipe.hair].details, ...personal.hairFit.notes]) assert.ok(plan.prompt.includes(text), recipe.id + text);
    assert.ok(!plan.prompt.includes(recipe.subject));
    const makeupOnly = createChatGPTMakeupPlan({ style: item, preferences: DEFAULT_PREFERENCES, includeHair: false, hairDirection: "", faceShape: shape });
    assert.deepEqual(makeupOnly.hairDetails, []); assert.equal(makeupOnly.editsHair, false);
    const custom = createChatGPTMakeupPlan({ style: item, preferences: DEFAULT_PREFERENCES, includeHair: true, hairReference: true, hairDirection: "", reference: { fileName: "own.png", label: "本人自选", isCustom: true }, faceShape: shape });
    assert.ok(!custom.hairDetails.some(note => note.includes(HAIR_LAYOUTS[recipe.hair].keep)));
  }
});

test("青黛下根与铜色细线检索核对本区域颜色和技法，不借同色口红或整眼影", () => {
  for (const [id, good, wrong] of [
    ["petrol-lower-smudge", "Petrol blue green reverse lower eyeliner smudge tutorial", ["Petrol blue green upper lid eyeshadow tutorial", "Brown reverse lower eyeliner and petrol blue green lips makeup tutorial"]],
    ["copper-vermilion-line", "Fine copper upper eyeliner makeup tutorial", ["Black upper eyeliner and copper lipstick makeup tutorial", "Silver fine eyeliner makeup tutorial"]],
  ]) {
    const eyes = createTutorialSearchPlans(style(id))[0].scopes[1];
    assert.deepEqual(rankTutorialVideos(videos([good, ...wrong]), eyes.query, eyes).map(item => item.title), [good]);
  }
  const lips = createTutorialSearchPlans(style("blackberry-blurred-lip"))[0].scopes[2];
  const good = "Blackberry deep plum blurred gradient lips tutorial";
  assert.deepEqual(rankTutorialVideos(videos([good, "Blackberry eyeshadow and pink blurred lips tutorial", "Blackberry glossy lip tutorial"]), lips.query, lips).map(item => item.title), [good]);
});

test("灰梅颊晕整妆与局部腮红区分，不借梅紫眼影或唇色通过腮红核对", () => {
  const plans = createTutorialSearchPlans(style("muted-plum-cheeks"));
  const whole = plans[0].scopes[0], cheeks = plans[2].scopes[1];
  assert.equal(whole.evidenceRegion, "cheeks"); assert.match(cheeks.query, /灰梅紫.*腮红/);
  const good = "Muted plum mauve satin blush inner cheek blending full face makeup tutorial";
  const wrong = ["Plum eyeshadow with peach blush makeup tutorial", "Pink blush and plum lips makeup tutorial", "Peach satin blush full face makeup tutorial"];
  for (const scope of [whole, cheeks]) assert.deepEqual(rankTutorialVideos(videos([good, ...wrong]), scope.query, scope).map(item => item.title), [good]);
  const local = "Muted plum blush blending tutorial";
  assert.equal(rankTutorialVideos(videos([local]), whole.query, whole).length, 0);
  assert.equal(rankTutorialVideos(videos([local]), cheeks.query, cheeks).length, 1);
});
