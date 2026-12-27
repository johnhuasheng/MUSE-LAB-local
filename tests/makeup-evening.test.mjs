import assert from "node:assert/strict";
import test from "node:test";
import { readFile } from "node:fs/promises";
import { registerHooks } from "node:module";
import sharp from "sharp";
import { EVENING_RECIPES } from "../lib/makeup-evening.ts";
import { MAKEUP_STYLES, DEFAULT_PREFERENCES, filterMakeupCatalog, rankMakeupStyles } from "../lib/makeup-catalog.ts";
import { createTutorialSearchPlans, validTutorialPlan } from "../lib/tutorial-plan.ts";
import { HAIR_PRESETS } from "../lib/look-details.ts";
import { createPersonalizedMakeup } from "../lib/personalized-makeup.ts";
import { rankTutorialVideos } from "../lib/video-relevance.ts";
import { additionalMatchEvidence, styleEmphasis } from "../lib/makeup-match.ts";
import { createRecommendationPlan, matchesRecommendationPreferences } from "../lib/recommendation-plan.ts";
registerHooks({ resolve(specifier, context, nextResolve) {
  if (specifier.startsWith("./") && context.parentURL?.includes("/lib/") && !/\.[a-z]+$/i.test(specifier)) return nextResolve(`${specifier}.ts`, context);
  return nextResolve(specifier, context);
} });
const { createChatGPTMakeupPlan } = await import("../lib/chatgpt-makeup-plan.ts");
const metrics = { faceRatio: 1.2, jawRatio: .75, lowerFace: .38, eyeSpacing: .22, eyeSpan: .18, mouthWidth: .38, noseWidth: .2, lipFullness: .15 };
const style = id => MAKEUP_STYLES.find(item => item.id === id);
const videos = titles => titles.map((title, index) => ({ title, author: "Synthetic unit fixture", url: `https://www.bilibili.com/video/BV123456789${index}` }));

test("最新六款独立参考保留源PNG、实际生成指令、四区域和完整本款发型，人物设定不进入本人指令", async () => {
  const manifest = JSON.parse(await readFile(new URL("../assets/evening-reference-generation/prompts.json", import.meta.url), "utf8"));
  assert.equal(manifest.userPhotosUsed, false); assert.equal(manifest.fictionalAdultsOnly, true);
  assert.equal(EVENING_RECIPES.length, 6); assert.ok(MAKEUP_STYLES.length >= 100);
  assert.deepEqual(filterMakeupCatalog(MAKEUP_STYLES, "", "all", "evening", "recommended").map(item => item.id), EVENING_RECIPES.map(item => item.id));
  for (const recipe of EVENING_RECIPES) {
    const item = style(recipe.id), saved = manifest.styles.find(entry => entry.id === recipe.id);
    assert.ok(saved.prompt.includes("fictional adult")); assert.ok(saved.generatedPath.endsWith(".png"));
    assert.deepEqual(item.visualTargets, recipe.targets); assert.equal(item.hairPreset, recipe.hair);
    const personal = createPersonalizedMakeup(item, metrics, "round", "full", { eyelid: "limited" });
    const plan = createChatGPTMakeupPlan({ style: item, preferences: DEFAULT_PREFERENCES, includeHair: true, hairReference: true, hairDirection: "本款参考", placementSteps: personal.steps });
    for (const text of [...recipe.targets, ...HAIR_PRESETS[recipe.hair].details]) assert.ok(plan.prompt.includes(text), recipe.id + text);
    assert.ok(!plan.prompt.includes(recipe.subject)); assert.match(plan.prompt, /同时完成|妆容与发型|本轮同时/);
    assert.ok(createTutorialSearchPlans(item, "round").every(validTutorialPlan));
    for (const [folder, extension] of [["assets/evening-reference-generation/originals", "png"], ["public/references", "webp"]]) {
      const meta = await sharp(await readFile(new URL(`../${folder}/${recipe.id}.${extension}`, import.meta.url))).metadata();
      assert.equal(meta.width, 1024); assert.equal(meta.height, 1536);
    }
  }
});

test("长春花检索不退回普通蓝色，分叉翼不借白色折线或单翼黑线", () => {
  const cases = [
    ["periwinkle-satin", "Periwinkle blue violet eyeshadow full face makeup tutorial", ["Blue eyeshadow full face makeup tutorial", "Pink eyeshadow full face makeup tutorial"]],
    ["ink-forked-wing", "Black forked double wing eyeliner full face makeup tutorial", ["White forked double wing eyeliner full face makeup tutorial", "Black single wing eyeliner full face makeup tutorial"]],
    ["caramel-inner-glow", "Caramel gold inner corner highlight full face makeup tutorial", ["Gold full lid eyeshadow makeup tutorial", "Caramel lipstick with white inner corner eye makeup tutorial"]],
  ];
  for (const [id, good, wrong] of cases) {
    const [whole, eyes] = createTutorialSearchPlans(style(id))[0].scopes;
    for (const scope of [whole, eyes]) assert.deepEqual(rankTutorialVideos(videos([good, ...wrong]), scope.query, scope).map(item => item.title), [good], id);
  }
});

test("银玫下内光同时核对银粉色与下内根区域，不借全银上眼皮或粉色唇", () => {
  const [whole, eyes] = createTutorialSearchPlans(style("silver-rose-lower"))[0].scopes;
  const good = "Silver pink lower inner corner highlight full face makeup tutorial";
  const wrong = ["Silver upper lid eyeshadow and pink lips full face makeup tutorial", "Pink inner corner highlight full face makeup tutorial", "Silver lower inner corner and pink glossy lips makeup tutorial"];
  for (const scope of [whole, eyes]) assert.deepEqual(rankTutorialVideos(videos([good, ...wrong]), scope.query, scope).map(item => item.title), [good]);
  for (const eyelid of ["limited", "open", "unknown"]) assert.equal(additionalMatchEvidence(style("silver-rose-lower"), metrics, { eyelid, geometryReliable: false }).score, 0);
  assert.match(createPersonalizedMakeup(style("silver-rose-lower"), metrics, null, "unspecified", { eyelid: "limited" }).regions[0].placement, /下睫根内三分之一.*上眼皮仍留白/);
  assert.match(createPersonalizedMakeup(style("ink-forked-wing"), metrics, "round", "full", { eyelid: "limited" }).regions[0].placement, /原皮肤小楔形.*缩窄/);
});

test("杏玫双区颊以两种腮红色与接边为整妆重点，不从眼唇借色，位置适配不丢双区", () => {
  const plans = createTutorialSearchPlans(style("peach-rose-dual-blush"), "long", "层次", "lean");
  const whole = plans[0].scopes[0], cheeks = plans[2].scopes[1];
  assert.equal(whole.evidenceRegion, "cheeks"); assert.equal(whole.requiredGroups.length, 4);
  assert.match(cheeks.query, /杏桃.*灰玫.*双区腮红/);
  const good = "Peach inner dusty rose outer two zone blush full face makeup tutorial";
  const wrong = ["Peach blush and dusty rose lips full face makeup tutorial", "Peach single blush full face makeup tutorial", "Dusty rose eye makeup with peach two tone blush makeup tutorial"];
  for (const scope of [whole, cheeks]) assert.deepEqual(rankTutorialVideos(videos([good, ...wrong]), scope.query, scope).map(item => item.title), [good]);
  const local = "Peach dusty rose two zone blush makeup tutorial";
  assert.equal(rankTutorialVideos(videos([local]), whole.query, whole).length, 0);
  assert.equal(rankTutorialVideos(videos([local]), cheeks.query, cheeks).length, 1);
  for (const shape of [null, "round", "square", "oval", "long", "heart", "diamond", "pear"]) for (const fullness of ["unspecified", "full", "balanced", "lean"]) {
    const personal = createPersonalizedMakeup(style("peach-rose-dual-blush"), metrics, shape, fullness);
    assert.match(personal.regions[2].placement, /杏内玫外.*不混成单色/);
    assert.equal(personal.regions[2].target, style("peach-rose-dual-blush").visualTargets[2]);
  }
});

test("展开更多只加入明确偏好合格款，保持首批顺序，不修改配方或原排名", () => {
  for (const occasion of ["daily", "work", "date", "camera", "evening"]) for (const intensity of ["light", "balanced", "bold"]) for (const palette of ["any", "warm", "cool", "neutral"]) for (const focus of ["auto", "eyes", "lips", "cheeks", "balanced"]) {
    const preferences = { ...DEFAULT_PREFERENCES, occasion, intensity, palette }, context = { focus, geometryReliable: true };
    const ranked = rankMakeupStyles(metrics, preferences, MAKEUP_STYLES, "oval", "lean", context), saved = JSON.stringify(ranked);
    let previous = [];
    for (const count of [3, 6, 9, 100]) {
      const plan = createRecommendationPlan(ranked, preferences, context, count);
      if (count > 3) assert.equal(plan.styles.length, Math.min(count, plan.eligibleCount));
      else assert.ok(plan.styles.length <= Math.min(count, plan.eligibleCount));
      assert.deepEqual(plan.styles.slice(0, previous.length).map(item => item.id), previous);
      assert.equal(new Set(plan.styles.map(item => item.id)).size, plan.styles.length);
      assert.ok(plan.styles.every(item => matchesRecommendationPreferences(item, preferences, context)));
      previous = plan.styles.map(item => item.id);
    }
    assert.equal(JSON.stringify(ranked), saved);
  }
});

test("明确本款重点优先于标签字样，双区腮红不会因玫棕唇配角被当成唇部主角", () => {
  for (const recipe of EVENING_RECIPES) {
    const item = style(recipe.id), emphasis = styleEmphasis(item);
    assert.equal(item.primaryFocus, recipe.primaryFocus);
    for (const focus of ["eyes", "lips", "cheeks"]) {
      assert.equal(emphasis[focus === "eyes" ? "eyeFocus" : focus === "lips" ? "lipFocus" : "cheekFocus"], focus === recipe.primaryFocus);
      const preferences = { ...DEFAULT_PREFERENCES, occasion: recipe.occasions[0], intensity: ({ 1: "light", 2: "balanced", 3: "bold" })[recipe.intensity] };
      assert.equal(matchesRecommendationPreferences(item, preferences, { focus }), focus === recipe.primaryFocus);
    }
  }
});
