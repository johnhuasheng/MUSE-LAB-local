import { readFile } from "node:fs/promises";
import assert from "node:assert/strict";
import test from "node:test";
import { registerHooks } from "node:module";
import sharp from "sharp";
registerHooks({ resolve(specifier, context, nextResolve) {
  return nextResolve(specifier.startsWith("./") && context.parentURL?.includes("/lib/") && !/\.[a-z]+$/i.test(specifier) ? `${specifier}.ts` : specifier, context);
} });
const { MAKEUP_STYLES, DEFAULT_PREFERENCES, rankMakeupStyles } = await import("../lib/makeup-catalog.ts");
const { EASTASIA_DETAIL_RECIPES } = await import("../lib/makeup-eastasia-detail.ts");
const { createPersonalizedMakeup } = await import("../lib/personalized-makeup.ts");
const { createChatGPTMakeupPlan } = await import("../lib/chatgpt-makeup-plan.ts");
const { createBeautyAdvice } = await import("../lib/beauty-advice.ts");
const { personalEyeTechniqueFit } = await import("../lib/eye-technique-fit.ts");
const { createTutorialSearchPlans, validTutorialPlan } = await import("../lib/tutorial-plan.ts");
const { rankTutorialVideos } = await import("../lib/video-relevance.ts");
const { techniqueVideosFor } = await import("../lib/technique-videos.ts");
const metrics = { faceRatio: 1.24, lowerFace: .36, eyeSpacing: .2, eyeSpan: .2, eyeGapToEyeWidth: 1, noseWidth: .2, mouthWidth: .36, lipFullness: .1, jawRatio: .75 };
const styles = EASTASIA_DETAIL_RECIPES.map(recipe => MAKEUP_STYLES.find(style => style.id === recipe.id));
test("两款新图有独立原图、WebP和实际提示，非用户照片外传", async () => {
  const manifest = JSON.parse(await readFile(new URL("../assets/eastasia-detail-generation/prompts.json", import.meta.url), "utf8"));
  assert.equal(manifest.userPhotosUsed, false); assert.equal(manifest.fictionalAdultsOnly, true); assert.equal(manifest.specs.length, 2);
  for (const [i, style] of styles.entries()) {
    assert.equal(style.collection, "eastasia"); assert.deepEqual(style.visualTargets, EASTASIA_DETAIL_RECIPES[i].targets);
    assert.equal(style.hairPreset, EASTASIA_DETAIL_RECIPES[i].hair);
    for (const path of [`assets/eastasia-detail-generation/originals/${style.id}.png`, `public/references/${style.id}.webp`]) {
      const meta = await sharp(await readFile(new URL(`../${path}`, import.meta.url))).metadata();
      assert.equal(meta.width, 1024); assert.equal(meta.height, 1536);
    }
    const prompt = createChatGPTMakeupPlan({ style, preferences: DEFAULT_PREFERENCES, includeHair: true, hairDirection: style.hairPreset, hairReference: true }).prompt;
    for (const target of style.visualTargets) assert.ok(prompt.includes(target));
    assert.doesNotMatch(prompt, /fictional|East Asian|age 29|age 34/);
  }
});
test("七轮廓三面颊三眼皮空间保留本人区域配方与可复算规则", () => {
  for (const style of styles) for (const shape of ["round", "square", "oval", "long", "heart", "diamond", "pear"]) for (const fullness of ["full", "balanced", "lean"]) for (const eyelid of ["limited", "open", "unknown"]) {
    const context = { eyelid }, plan = createPersonalizedMakeup(style, metrics, shape, fullness, context);
    assert.deepEqual(plan.regions.map(region => region.target), style.visualTargets); assert.equal(plan.hairFit.presetId, style.hairPreset);
    const ranked = rankMakeupStyles(metrics, DEFAULT_PREFERENCES, [style], shape, fullness, context)[0];
    assert.ok(Math.abs(ranked.contributions.reduce((sum, item) => sum + item.value, 0) - ranked.ruleScore) < .000001);
    assert.match(plan.regions[0].placement, style.id === "beige-lower-ridge" ? /原有下睑中央窄凸面/ : /上睫根与外三分之一/);
  }
});
test("下睑不借上眼皮面积加分；根部渐层由本人补充而非自动猜褶皱", () => {
  for (const eyelid of ["limited", "open", "unknown"]) assert.equal(personalEyeTechniqueFit(styles[0], metrics, { eyelid }).ruleBonus, 0);
  assert.equal(personalEyeTechniqueFit(styles[1], metrics, { eyelid: "limited" }).ruleBonus, .8);
  assert.equal(personalEyeTechniqueFit(styles[1], metrics, { eyelid: "unknown" }).ruleBonus, 0);
  assert.match(personalEyeTechniqueFit(styles[1], metrics, { eyelid: "limited" }).notes.join("；"), /不代表识别出单眼皮/);
  assert.match(createPersonalizedMakeup(styles[0], metrics, null, "unspecified", { geometryReliable: false }).regions[0].placement, /没有明确凸面.*不新画/);
});
test("整妆还核对独立唇区，不借其他区域颜色；局部视频不充当整妆", () => {
  const plans = createTutorialSearchPlans(styles[1], "round", "", "full", "starter"); assert.ok(plans.every(validTutorialPlan));
  const whole = plans[0].scopes[0], video = title => ({ title, author: "fixture", url: "https://www.youtube.com/watch?v=fixture" });
  assert.equal(rankTutorialVideos([video("棕色睫根渐层全妆教程，玫棕柔哑光唇")], whole.query, whole).length, 1);
  for (const title of ["棕色睫根渐层眼妆教程", "棕色睫根渐层全妆教程，玫棕亮泽唇", "玫棕柔哑光眼影全妆教程，红色唇", "棕色睫根渐层全妆教程，玫棕柔哑光腮红"]) assert.equal(rankTutorialVideos([video(title)], whole.query, whole).length, 0, title);
  assert.equal(validTutorialPlan({ ...plans[0], scopes: [{ ...whole, regionChecks: [{ region: "ethnicity", groups: [["a"]] }] }] }), false);
  for (const style of styles) { assert.deepEqual(techniqueVideosFor(style.id, "whole"), []); assert.equal(techniqueVideosFor(style.id, "eyes")[0].reviewLevel, "text"); }
});
test("本款帘式层次发须同时有刘海和层次，来源按款式作用域", () => {
  const scope = createTutorialSearchPlans(styles[1])[1].scopes[1];
  const video = title => ({ title, author: "fixture", url: "https://www.youtube.com/watch?v=fixture" });
  assert.equal(rankTutorialVideos([video("HOW TO STYLE CURTAIN BANGS AND LAYERS with inward ends hair tutorial")], scope.query, scope).length, 1);
  for (const title of ["Long layers hair styling tutorial", "Curtain bangs hair styling tutorial", "HOW TO STYLE CURTAIN BANGS AND LAYERS hair tutorial"]) assert.equal(rankTutorialVideos([video(title)], scope.query, scope).length, 0);
  assert.equal(techniqueVideosFor(styles[1].id, "hair-technique", "curtain-layers").length, 1);
  assert.equal(techniqueVideosFor(styles[0].id, "hair-technique", "curtain-layers").length, 0);
});
test("文字步骤有具体落点、工具、接边、停止条件和自查", () => {
  const a = createBeautyAdvice(metrics, styles[0], "starter", "round", "full", true, {});
  const b = createBeautyAdvice(metrics, styles[1], "starter", "square", "lean", true, { eyelid: "limited" });
  assert.match(a.topics[0].practice.filter(item => item.region === "eyes").map(item => item.action).join("；"), /微笑.*放松.*没有明确凸面/);
  assert.match(b.topics[0].practice.filter(item => item.region === "eyes").map(item => item.action).join("；"), /每接一次边就睁眼核对/);
  for (const topic of [...a.topics, ...b.topics]) for (const step of topic.practice) for (const key of ["tools", "action", "boundary", "check"]) assert.ok(step[key].length > 5);
});
test("出图次要设置默认收起但保留变更撤销确认、主要发型与准备入口", async () => {
  const source = await readFile(new URL("../components/chatgpt-makeup-studio.tsx", import.meta.url), "utf8");
  assert.match(source, /<details className="studio-options"><summary>调整妆感/);
  assert.match(source, /<details className="studio-region-details"><summary>查看眼、眉、颊、唇/);
  assert.match(source, /studio-current-look/); assert.match(source, /准备 ChatGPT 出图方案/);
  assert.match(source, /aria-label="发型方向"[^]*?invalidate\(\); setHairChoice/);
});

test("本款肩长帘式内弯与通用外翻分开，手动换发型不会被变体覆盖", () => {
  const style = styles[1];
  const native = createChatGPTMakeupPlan({ style, preferences: DEFAULT_PREFERENCES, includeHair: true, hairDirection: "本款肩长帘式层次", hairReference: true });
  assert.match(native.hairDetails.join("；"), /肩长.*轻内弯/);
  assert.ok(!native.hairDetails.some(item => item === "发尾有柔和外翻弯曲"));
  const manual = createChatGPTMakeupPlan({ style, preferences: DEFAULT_PREFERENCES, includeHair: true, hairDirection: "松弛低马尾", hairPresetId: "low-pony", hairReference: false });
  assert.match(manual.hairDetails.join("；"), /低马尾/); assert.doesNotMatch(manual.hairDetails.join("；"), /肩长|帘式/);
  const advice = createBeautyAdvice(metrics, style, "starter", "square", "lean", true, {});
  assert.match(advice.topics[1].practice.map(item => item.action).join("；"), /末端轻内弯/);
});
