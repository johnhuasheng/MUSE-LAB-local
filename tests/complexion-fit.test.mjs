import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { registerHooks } from "node:module";
import sharp from "sharp";
import { photoLightness, assessComplexionPatches, resolveComplexion, complexionPlacementNotes, COMPLEXION_DEPTHS } from "../lib/photo-complexion.ts";
import { orderComparableReferences, referenceComplexionDistance } from "../lib/reference-complexion.ts";
import { MAKEUP_STYLES, DEFAULT_PREFERENCES, rankMakeupStyles, filterMakeupCatalog } from "../lib/makeup-catalog.ts";
import { GLOBAL_RECIPES } from "../lib/makeup-global.ts";
import { createRecommendationPlan, matchesRecommendationPreferences } from "../lib/recommendation-plan.ts";
import { createPersonalizedMakeup } from "../lib/personalized-makeup.ts";
import { createTutorialSearchPlans, validTutorialPlan } from "../lib/tutorial-plan.ts";
import { rankTutorialVideos } from "../lib/video-relevance.ts";
import { HAIR_PRESETS } from "../lib/look-details.ts";
import { techniqueArticlesFor } from "../lib/technique-articles.ts";
registerHooks({ resolve(specifier, context, nextResolve) {
  if (specifier.startsWith("./") && context.parentURL?.includes("/lib/") && !/\.[a-z]+$/i.test(specifier)) return nextResolve(`${specifier}.ts`, context);
  return nextResolve(specifier, context);
} });
const { createChatGPTMakeupPlan } = await import("../lib/chatgpt-makeup-plan.ts");
const pixels = rgb => Array.from({ length: 64 }, () => [...rgb]);
const metrics = { faceRatio: 1.2, jawRatio: .766, templeRatio: .85, eyeSpacing: .22, eyeSpan: .2, lowerFace: .38, mouthWidth: .38, noseWidth: .2, lipFullness: .1 };
const style = id => MAKEUP_STYLES.find(item => item.id === id);
const candidates = titles => titles.map((title, i) => ({ title, author: "Synthetic metadata", url: `https://www.bilibili.com/video/BV12345678${i}` }));

test("照片亮度比较单调，浅深皮肤均能采样，不从颜色返回种族、底调或粉底色号", () => {
  assert.ok(Math.abs(photoLightness([255, 255, 255]) - 100) < .01);
  assert.equal(photoLightness([0, 0, 0]), 0);
  const rgbValues = [[64, 40, 32], [103, 69, 54], [155, 111, 88], [218, 188, 164]];
  let previous = -1;
  for (const rgb of rgbValues) {
    const sample = assessComplexionPatches([pixels(rgb), pixels(rgb), pixels(rgb)]);
    assert.equal(sample.usable, true); assert.ok(sample.lightness > previous); previous = sample.lightness;
    assert.deepEqual(Object.keys(sample).sort(), ["usable", "lightness", "depth", "rgb", "patches", "spread", "reason"].sort());
    assert.match(sample.reason, /不是真实底调、种族或粉底色号/);
  }
});
test("缺失、非有限数值、强偏色、过曝、明显不均匀和定位受限不强猜肤色", () => {
  for (const patches of [[], [pixels([170, 130, 100])], [pixels([170, 130, 100]), pixels([170, 130, 100]), pixels([250, 251, 253])], [pixels([120, 200, 120]), pixels([120, 200, 120]), pixels([120, 200, 120])], [pixels([60, 40, 30]), pixels([200, 170, 140]), pixels([200, 170, 140])], [pixels([NaN, 20, 20]), pixels([200, 170, 140]), pixels([200, 170, 140])]]) {
    const sample = assessComplexionPatches(patches); assert.equal(sample.usable, false); assert.equal(sample.lightness, null); assert.equal(sample.depth, null);
  }
  assert.equal(assessComplexionPatches([pixels([180, 140, 110]), pixels([180, 140, 110]), pixels([180, 140, 110])], false).usable, false);
});
test("稳健皮肤中位数不被少量高光、背景色改变；自动和手动深浅及关闭各自独立", () => {
  const patch = pixels([180, 140, 110]); patch.push(...Array.from({ length: 6 }, () => [255, 255, 255]));
  const sample = assessComplexionPatches([patch, patch, patch]); assert.equal(sample.usable, true); assert.deepEqual(sample.rgb, [180, 140, 110]);
  assert.equal(resolveComplexion("auto", sample).source, "photo"); assert.equal(resolveComplexion("off", sample), null);
  assert.equal(resolveComplexion("auto", { ...sample, usable: false }), null);
  for (const option of COMPLEXION_DEPTHS) { const manual = resolveComplexion(option.id, null); assert.equal(manual.source, "manual"); assert.equal(manual.depth, option.id); }
});
test("参考深浅只在合格偏好中排序，不改变原有规则分、配方或完整图库", () => {
  const input = [{ id: "distant", ruleScore: 25 }, { id: "close", ruleScore: 12 }, { id: "unknown", ruleScore: 100 }];
  const data = { distant: { usable: true, lightness: 35 }, close: { usable: true, lightness: 72 }, unknown: { usable: false, lightness: null } };
  const snapshot = JSON.stringify(input);
  const target = resolveComplexion("light", null);
  assert.equal(orderComparableReferences(input, target, data)[0].id, "close");
  assert.equal(referenceComplexionDistance("unknown", target, data), null);
  assert.equal(orderComparableReferences(input, null, data), input); assert.equal(JSON.stringify(input), snapshot);
  for (const depth of COMPLEXION_DEPTHS) for (const palette of ["any", "warm", "cool", "neutral"]) {
    const preferences = { ...DEFAULT_PREFERENCES, palette }; const context = { complexion: resolveComplexion(depth.id, null) };
    const ranked = rankMakeupStyles(metrics, preferences, MAKEUP_STYLES, "oval", "balanced", context);
    const plan = createRecommendationPlan(ranked, preferences, context);
    assert.ok(plan.styles.every(item => matchesRecommendationPreferences(item, preferences, context)));
    assert.equal(ranked.length, MAKEUP_STYLES.length); assert.ok(plan.styles.length <= 3);
    if (plan.styles.length) {
      const eligible = ranked.filter(item => matchesRecommendationPreferences(item, preferences, context));
      assert.equal(plan.styles[0].id, orderComparableReferences(eligible, context.complexion)[0].id);
    }
  }
});
test("同一肤色提示用于本人方案和出图，不漂白晒黑，不猜底调，不吞掉四区定位", () => {
  for (const depth of ["very-deep", "medium", "very-light"]) {
    const context = { complexion: resolveComplexion(depth, null), undertone: "olive", eyelid: "limited", focus: "lips" };
    const personal = createPersonalizedMakeup(style("cocoa-cherry-gloss"), metrics, "square", "full", context);
    const notes = [...personal.preferenceNotes, ...personal.regions.map(region => `${region.region}本人定位：${region.placement}`)];
    const plan = createChatGPTMakeupPlan({ style: style("cocoa-cherry-gloss"), preferences: DEFAULT_PREFERENCES, includeHair: true, hairReference: true, hairDirection: "本款参考", placementSteps: notes });
    for (const text of complexionPlacementNotes(context.complexion, context.undertone)) assert.ok(plan.prompt.includes(text));
    for (const region of personal.regions) assert.ok(plan.prompt.includes(region.placement));
    assert.match(plan.prompt, /不漂白、晒黑/); assert.match(plan.prompt, /底调.*自己确认|自己确认.*底调/);
  }
});
test("2款新妆容均有独立源图、四区目标、对应发型与详细一致的本人编辑指令", async () => {
  const manifest = JSON.parse(await readFile(new URL("../assets/complexion-reference-fit/prompts.json", import.meta.url), "utf8"));
  assert.equal(manifest.userPhotosUsed, false); assert.equal(manifest.fictionalAdultsOnly, true);
  assert.deepEqual(filterMakeupCatalog(MAKEUP_STYLES, "", "all", "global", "recommended").map(item => item.id), GLOBAL_RECIPES.map(item => item.id));
  assert.equal(new Set(MAKEUP_STYLES.map(item => item.image)).size, MAKEUP_STYLES.length);
  for (const recipe of GLOBAL_RECIPES) {
    const item = style(recipe.id); assert.deepEqual(item.visualTargets, recipe.targets); assert.equal(item.hairPreset, recipe.hair);
    const plan = createChatGPTMakeupPlan({ style: item, preferences: DEFAULT_PREFERENCES, includeHair: true, hairReference: true, hairDirection: "本款参考" });
    for (const text of [...recipe.targets, ...HAIR_PRESETS[recipe.hair].details, recipe.detail.finish]) assert.ok(plan.prompt.includes(text));
    assert.ok(!plan.prompt.includes(recipe.subject)); assert.ok(manifest.styles.find(entry => entry.id === recipe.id).prompt.includes("fictional adult"));
    for (const [folder, ext] of [["assets/complexion-reference-fit/originals", "png"], ["public/references", "webp"]]) { const meta = await sharp(await readFile(new URL(`../${folder}/${recipe.id}.${ext}`, import.meta.url))).metadata(); assert.equal(meta.width, 1024); assert.equal(meta.height, 1536); }
    assert.ok(createTutorialSearchPlans(item, "round").every(validTutorialPlan));
  }
});
test("上下双色检索须同时核对铜金、梅紫与分区，不用单色眼或另一唇色补数", () => {
  const scopes = createTutorialSearchPlans(style("amber-plum-split"))[0].scopes.slice(0, 2);
  const good = "Copper bronze gold upper lower two tone plum eyeshadow full face makeup tutorial";
  const wrong = ["Gold eyeshadow full face makeup tutorial", "Copper upper lower two tone eyeshadow with plum lips makeup tutorial"];
  for (const scope of scopes) assert.deepEqual(rankTutorialVideos(candidates([good, ...wrong]), scope.query, scope).map(item => item.title), [good]);
  assert.match(createPersonalizedMakeup(style("amber-plum-split"), metrics, "round", "full", { eyelid: "limited" }).regions[0].placement, /上眼皮露出较少.*不加高眼窝/);
});
test("双调漆唇检索须同一区域有两色及亮泽渐层，不能只凭gloss或另一眼色通过", () => {
  const scopes = createTutorialSearchPlans(style("cocoa-cherry-gloss"))[0].scopes;
  const good = "Brown cocoa cherry glossy ombre lips full face makeup tutorial";
  const wrong = ["Brown cherry matte ombre lips makeup tutorial", "Brown eyeshadow with cherry glossy ombre lips makeup tutorial", "Cherry red gloss lips full face makeup tutorial"];
  for (const scope of [scopes[0], scopes[2]]) assert.deepEqual(rankTutorialVideos(candidates([good, ...wrong]), scope.query, scope).map(item => item.title), [good]);
});
test("发型局部检索对应所选参考，紧卷不混入直发，盘发不检索普通长层次", () => {
  for (const [id, good, wrong] of [["amber-plum-split", "Natural coily hair finger coils styling tutorial", "Straight hair face framing layers blow dry tutorial"], ["bronze-terra", "Textured messy bun hair styling tutorial", "Long hair layers styling tutorial"], ["cocoa-cherry-gloss", "Airy chin length bob hair styling tutorial", "Long hair waves styling tutorial"]]) {
    const scope = createTutorialSearchPlans(style(id), "round")[1].scopes[1];
    assert.equal(validTutorialPlan({ topicId: "hair", scopes: [scope] }), true);
    assert.deepEqual(rankTutorialVideos(candidates([good, wrong]), scope.query, scope).map(item => item.title), [good]);
  }
  assert.equal(techniqueArticlesFor("amber-plum-split", "whole").length, 0);
  assert.equal(techniqueArticlesFor("amber-plum-split", "hair-technique").length, 1);
  assert.match(techniqueArticlesFor("cocoa-cherry-gloss", "lips")[0].evidence, /未完整读取/);
});
