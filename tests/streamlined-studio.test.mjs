import assert from "node:assert/strict";
import test from "node:test";
import { readFile } from "node:fs/promises";
import { registerHooks } from "node:module";
import sharp from "sharp";
registerHooks({ resolve(specifier, context, nextResolve) {
  if (specifier.startsWith("./") && context.parentURL?.includes("/lib/") && !/\.[a-z]+$/i.test(specifier)) return nextResolve(`${specifier}.ts`, context);
  return nextResolve(specifier, context);
} });
const { MAKEUP_STYLES, DEFAULT_PREFERENCES, rankMakeupStyles } = await import("../lib/makeup-catalog.ts");
const { EASTASIA_STUDIO_RECIPES } = await import("../lib/makeup-eastasia-studio.ts");
const { personalCheekTechniqueFit } = await import("../lib/cheek-technique-fit.ts");
const { personalEyeTechniqueFit } = await import("../lib/eye-technique-fit.ts");
const { createPersonalizedMakeup } = await import("../lib/personalized-makeup.ts");
const { createChatGPTMakeupPlan, createFacePlacementNotes } = await import("../lib/chatgpt-makeup-plan.ts");
const { createBeautyAdvice } = await import("../lib/beauty-advice.ts");
const { createTutorialSearchPlans, validTutorialPlan } = await import("../lib/tutorial-plan.ts");
const { rankTutorialVideos } = await import("../lib/video-relevance.ts");
const { techniqueVideosFor } = await import("../lib/technique-videos.ts");
const metrics = { faceRatio: 1.2, lowerFace: .36, eyeSpacing: .2, eyeSpan: .2, eyeGapToEyeWidth: 1, noseWidth: .2, mouthWidth: .36, lipFullness: .1, jawRatio: .75, mouthOpenRatio: .02, midfaceSpaceRatio: .11 };
const style = id => MAKEUP_STYLES.find(item => item.id === id);
const cheek = style("apricot-under-eye-blush"), triangle = style("taupe-lower-triangle");

test("两款新增有独立原始PNG、WebP与实际提示，人物描述不进入本人出图指令", async () => {
  const manifest = JSON.parse(await readFile(new URL("../assets/streamlined-studio-generation/prompts.json", import.meta.url), "utf8"));
  assert.equal(manifest.userPhotosUsed, false); assert.equal(manifest.fictionalAdultsOnly, true);
  assert.equal(manifest.specs.length, 2); assert.equal(new Set(manifest.specs.map(item => item.generatedPath)).size, 2);
  for (const recipe of EASTASIA_STUDIO_RECIPES) {
    const entry = style(recipe.id), saved = manifest.specs.find(item => item.id === recipe.id);
    assert.deepEqual(entry.visualTargets, recipe.targets);
    assert.equal(entry.collection, "eastasia"); assert.equal(entry.hairPreset, recipe.hair);
    assert.match(saved.prompt, /fictional adult East Asian/);
    for (const path of [`assets/streamlined-studio-generation/originals/${recipe.id}.png`, `public/references/${recipe.id}.webp`]) {
      const meta = await sharp(await readFile(new URL(`../${path}`, import.meta.url))).metadata();
      assert.equal(meta.width, 1024); assert.equal(meta.height, 1536);
    }
    const prompt = createChatGPTMakeupPlan({ style: entry, preferences: DEFAULT_PREFERENCES, includeHair: true, hairDirection: "本款参考", hairReference: true }).prompt;
    for (const target of recipe.targets) assert.ok(prompt.includes(target));
    assert.doesNotMatch(prompt, /fictional|East Asian|age 3[25]/);
    assert.match(prompt, /本輪|本轮同时完成妆容和发型/);
  }
});

test("七轮廓乘三面颊乘三眼皮空间保留新款四区、发型及可复算规则", () => {
  for (const entry of [cheek, triangle]) for (const shape of ["round", "square", "oval", "long", "heart", "diamond", "pear"]) for (const fullness of ["full", "balanced", "lean"]) for (const eyelid of ["limited", "open", "unknown"]) {
    const context = { eyelid }, plan = createPersonalizedMakeup(entry, metrics, shape, fullness, context);
    assert.deepEqual(plan.regions.map(item => item.target), entry.visualTargets);
    assert.equal(plan.hairFit.presetId, entry.hairPreset);
    const ranked = rankMakeupStyles(metrics, DEFAULT_PREFERENCES, [entry], shape, fullness, context)[0];
    assert.ok(Math.abs(ranked.contributions.reduce((sum, part) => sum + part.value, 0) - ranked.ruleScore) < .000001);
    if (entry === cheek) { assert.match(plan.regions[2].placement, /高颧.*横向短铺/); assert.match(plan.regions[2].placement, /不向太阳穴斜拉/); assert.equal(plan.cheekFit.ruleBonus, -.4); }
    if (entry === triangle) { assert.equal(plan.eyeFit.area, "lower"); assert.equal(plan.eyeFit.ruleBonus, 0); assert.match(plan.regions[0].placement, /下根中央和内半留白/); }
  }
});

test("紧凑眼下间隔只收窄腮红纵向，不拒绝微笑、不猜体积或偷用受限比例", () => {
  assert.equal(personalCheekTechniqueFit(cheek, metrics).ruleBonus, -.4);
  for (const input of [{ ...metrics, midfaceSpaceRatio: undefined }, { ...metrics, midfaceSpaceRatio: NaN }, { ...metrics, midfaceSpaceRatio: .02 }, { ...metrics, midfaceSpaceRatio: .5 }, { ...metrics, mouthOpenRatio: .18 }]) assert.equal(personalCheekTechniqueFit(cheek, input).ruleBonus, 0);
  assert.equal(personalCheekTechniqueFit(cheek, metrics, { geometryReliable: false }).ruleBonus, 0);
  assert.equal(personalCheekTechniqueFit(triangle, metrics).placement, null);
  assert.equal(personalEyeTechniqueFit(triangle, metrics, { eyelid: "limited" }).ruleBonus, personalEyeTechniqueFit(triangle, metrics, { eyelid: "open" }).ruleBonus);
});

test("高颧特色范围不会被圆脸斜上模板覆盖：卡片、出图及修正同源", () => {
  const personal = createPersonalizedMakeup(cheek, metrics, "round", "full");
  const draft = createChatGPTMakeupPlan({ style: cheek, preferences: DEFAULT_PREFERENCES, includeHair: true, hairDirection: "半扎半披", faceShape: "round", fullness: "full", placementSteps: personal.regions.map(region => `${region.region}本人定位：${region.placement}`) });
  assert.ok(draft.prompt.includes(personal.regions[2].placement));
  assert.match(draft.prompt, /高颧横短/);
  assert.doesNotMatch(draft.prompt + draft.correctionConstraints.join("；"), /把本款腮红.*改为斜上|腮红布局：颧骨中段向耳前斜上/);
  assert.doesNotMatch(createFacePlacementNotes(metrics, "round", cheek.id).join("；"), /腮红位置：/);
  const manual = createChatGPTMakeupPlan({ style: cheek, preferences: DEFAULT_PREFERENCES, includeHair: false, hairDirection: "", faceShape: "round", contourIsManual: true, contourPresetId: "soft" });
  assert.match(manual.prompt, /手动方案为准/);
});

test("新检索要求颜色与真实下眼尾区域或眼下腮红，不收普通裸眼和上外V", () => {
  const trianglePlan = createTutorialSearchPlans(triangle, "square", "", "lean", "starter");
  const cheekPlan = createTutorialSearchPlans(cheek, "round", "", "full", "advanced");
  assert.ok([...trianglePlan, ...cheekPlan].every(validTutorialPlan));
  const eyes = trianglePlan[0].scopes.find(item => item.id === "eyes");
  const whole = cheekPlan[0].scopes.find(item => item.id === "whole");
  const video = title => ({ title, url: "https://www.bilibili.com/video/BV1test/", author: "fixture" });
  assert.equal(rankTutorialVideos([video("灰棕外下眼尾三角区眼妆教程")], eyes.query, eyes).length, 1);
  assert.equal(rankTutorialVideos([video("灰棕上眼皮外V眼影教程")], eyes.query, eyes).length, 0);
  assert.equal(rankTutorialVideos([video("米色裸眼桃粉缎光唇妆日常妆容教程")], whole.query, whole).length, 0);
  assert.equal(rankTutorialVideos([video("杏粉眼下腮红全妆妆容教程")], whole.query, whole).length, 1);
  assert.equal(whole.evidenceRegion, "cheeks");
  assert.equal(cheekPlan[2].scopes.length, 1);
  assert.equal(cheekPlan[2].scopes[0].id, "contour-technique");
  assert.match(cheekPlan[2].scopes[0].fallbackQuery, /杏粉.*眼下腮红/);
});

test("局部来源不填整妆：文字与片段核对层级各自明确", () => {
  for (const entry of [cheek, triangle]) assert.deepEqual(techniqueVideosFor(entry.id, "whole"), []);
  assert.equal(techniqueVideosFor(triangle.id, "eyes")[0].reviewLevel, "segments");
  assert.match(techniqueVideosFor(triangle.id, "eyes")[0].evidence, /4:26.*未完整观看/);
  const partial = techniqueVideosFor(cheek.id, "contour-technique")[0];
  assert.equal(partial.reviewLevel, "text"); assert.match(partial.evidence, /未观看/);
  assert.deepEqual(techniqueVideosFor(triangle.id, "contour-technique"), []);
});

test("文字步骤包含具体工具、顺序、边界与自查，不把高颧或三角区写成通用妆", () => {
  const a = createBeautyAdvice(metrics, cheek, "starter", "round", "full", true, {});
  const b = createBeautyAdvice(metrics, triangle, "starter", "square", "lean", true, {});
  assert.match(a.topics[0].practice.find(step => step.region === "cheeks").action, /第一步.*第二步.*第三步/);
  assert.match(b.topics[0].practice.filter(step => step.region === "eyes").map(step => step.action).join("；"), /小楔形.*下根中央.*干净小刷/);
  for (const topic of [...a.topics, ...b.topics]) for (const step of topic.practice) {
    assert.ok(step.tools.length > 0);
    for (const key of ["action", "boundary", "check"]) assert.ok(step[key].length > 15, `${step.title} ${key}`);
  }
});

test("页面默认收起图库、分页十二款、独立教程主题及逐步展开，筛选不触发出图", async () => {
  const app = await readFile(new URL("../app/beauty-lab.tsx", import.meta.url), "utf8");
  const practice = await readFile(new URL("../components/tutorial-practice.tsx", import.meta.url), "utf8");
  const css = await readFile(new URL("../app/studio-refinements.css", import.meta.url), "utf8");
  assert.match(app, /\[catalogOpen, setCatalogOpen\] = useState\(false\)/);
  assert.match(app, /catalogDisplay\.slice\(0, catalogPageCount\)/);
  assert.match(app, /hidden=\{activeTutorialTopic !== topic\.id\}/);
  assert.match(app, /const defaultScope = topic\.id === "hair".*item\.id === "hair-technique"/);
  assert.match(app, /setCatalogPage\(\{ key: catalogPageKey, count: catalogPageCount \+ 12 \}\)/);
  assert.match(practice, /className="practice-step"/);
  assert.doesNotMatch(practice, /className="detailed-practice" open/);
  assert.match(css, /\.advice-grid\.focused-advice \{ display: block/);
  assert.match(css, /\.focused-advice \.advice-card > h3 \{[^}]*min-height: 0/);
  assert.match(css, /\.focused-advice \.advice-card > p \{[^}]*min-height: 0/);
});
